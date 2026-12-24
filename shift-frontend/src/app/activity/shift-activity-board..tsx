import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import type { GridSortModel } from "@mui/x-data-grid";
import { Box, Button, Drawer, IconButton, Paper, Tooltip, Typography } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import RefreshIcon from "@mui/icons-material/Refresh";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { useDispatch, useSelector } from "react-redux";
import type { MRT_ColumnDef, MRT_PaginationState, MRT_SortingState } from "material-react-table";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import Table from "../../components/Table";
import DashboardStatTiles from "../../components/DashboardStatTiles";
import ShiftForm from "./add-form.";
import EditForm from "./update-form";
import Dashboard from "./shift-dashboard";
import ShiftSearchForm from "./shift-search-filter";
import ShiftHistory from "./shift-history";
import { deleteShift, getShiftSummary, searchShifts } from "../shift-api";
import {
    buildShiftSearchFilters, createInitialSearchFormData, getDate, hasInvalidSearchDateRange,
    removeSearchFilter, type ActiveFilterChip, type SearchData, type ShiftSearchFormData
} from "../filterUtils";
import {
    buildShiftOptionsData, renderShiftValue, ShiftActiveFiltersBar, ShiftCodeButton, ShiftDeleteDialog,
    ShiftFabMenu, shiftMasterColumns, showTimedAlert, type SummaryCounts, type SummaryFilter
} from "../shift-utils";
import {
    downloadShiftExcelTemplate, exportShiftsToExcel, processSelectedExcelFile, saveValidExcelRows,
    ShiftExcelPreviewDialog, type ExcelInvalidRow
} from "../shift-excel";
import type { ShiftResponse } from "../../types/shift";
import type { AppDispatch, RootState } from "../../redux/store";
import { setShifts } from "../../redux/shiftSlice";
import { fetchShiftDropdownOptions, invalidateShiftById, selectFreshDropdownOptions } from "../../redux/cacheSlice";
import FeedbackManagement from "./feedback-management";
import FeedbackActivityBoard from "./feedback-activity-board";

type PageType = "dashboard" | "master" | "feedback-management" | "feedback-activity";
const EMPTY_COUNTS: SummaryCounts = { total: 0, active: 0, inactive: 0, night: 0 };

function Activityboard({ activePage, onPageChange, username, role, onLogout }: 
    { activePage: PageType; onPageChange: (page: PageType) => void; username: string; role: string; onLogout: () => void }) {

    const [showForm, setShowForm] = useState(false);
    const [editShiftId, setEditShiftId] = useState<number | null>(null);
    const [searchParams, setSearchParams] = useState<Record<string, any>>({ status: true });
    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
    const [sortModel, setSortModel] = useState<GridSortModel>([{ field: "id", sort: "desc" }]);
    const [totalRows, setTotalRows] = useState(0);
    const [summaryCountsRefresh, setSummaryCountsRefresh] = useState(0);
    const [summaryCountsUpdate, setSummaryCountsUpdate] = useState({ version: 0, totalDelta: 0, activeDelta: 0, inactiveDelta: 0, nightDelta: 0 });
    const [showMoreFilters, setShowMoreFilters] = useState(false);
    const [counts, setCounts] = useState<SummaryCounts>(EMPTY_COUNTS);
    const [summaryMode, setSummaryMode] = useState<"beginning" | "date">("beginning");
    const [summaryRefreshKey, setSummaryRefreshKey] = useState(0);
    const initialFormData = createInitialSearchFormData();
    const [filters, setFilters] = useState<ShiftSearchFormData>(initialFormData);
    const [invalidDates, setInvalidDates] = useState({ createdDateFrom: false, createdDateTo: false });
    const filtersRef = useRef(filters);
    filtersRef.current = filters;
    const invalidDatesRef = useRef(invalidDates);
    invalidDatesRef.current = invalidDates;
    const previousSearchRef = useRef<{ formData: ShiftSearchFormData; filters: SearchData }>({ formData: { ...initialFormData }, filters: { status: true } });
    const lastSearchRef = useRef<string | null>(null);
    const summaryDateRangeRef = useRef<string | null>(null);
    const [historyTarget, setHistoryTarget] = useState<{ id: number; code: string } | null>(null);
    const [shiftToDelete, setShiftToDelete] = useState<ShiftResponse | null>(null);
    const excelFileInputRef = useRef<HTMLInputElement>(null);
    const [excelDialogOpen, setExcelDialogOpen] = useState(false);
    const [excelValidRows, setExcelValidRows] = useState<Record<string, unknown>[]>([]);
    const [excelInvalidRows, setExcelInvalidRows] = useState<ExcelInvalidRow[]>([]);
    const [downloadMenuAnchor, setDownloadMenuAnchor] = useState<HTMLElement | null>(null);
    const [fabHovered, setFabHovered] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [profileAnchorEl, setProfileAnchorEl] = useState<HTMLElement | null>(null);

    const dispatch = useDispatch<AppDispatch>();
    const dropdownOptions = useSelector(selectFreshDropdownOptions);
    const shifts = useSelector<RootState, ShiftResponse[]>((state) => state.shift.shifts);

    const setFormFilters = (next: ShiftSearchFormData) => {
        filtersRef.current = next;
        setFilters(next);
    };

    const setInvalidRange = (next: { createdDateFrom: boolean; createdDateTo: boolean }) => {
        invalidDatesRef.current = next;
        setInvalidDates(next);
    };

    const refreshDateSummaryIfNeeded = (data: ShiftSearchFormData) => {
        if (summaryMode !== "date") return;
        const range = JSON.stringify([data.createdDateFrom, data.createdDateTo]);
        if (summaryDateRangeRef.current !== range)
            setSummaryRefreshKey((prev) => prev + 1);
    };

    const matchesStatusFilter = (status: boolean) =>
        searchParams.status === true ? status === true : searchParams.status === false ? status === false : true;

    const fetchShifts = async () => {
        try {
            const sort = sortModel.length > 0 ? `${sortModel[0].field},${sortModel[0].sort}` : "id,asc";
            const response = await searchShifts({ ...searchParams }, paginationModel.page, paginationModel.pageSize, sort);
            dispatch(setShifts(response.data?.content ?? []));
            setTotalRows(response.data?.totalElements ?? 0);
        } catch (error) {
            console.error("Failed to fetch shifts:", error);
        }
    };

    useEffect(() => {
        void dispatch(fetchShiftDropdownOptions());
    }, [dispatch]);

    useEffect(() => {
        if (activePage === "master") void fetchShifts();
    }, [activePage, paginationModel, sortModel, searchParams]);

    useEffect(() => {
        if (!summaryCountsUpdate?.version) return;
        setCounts((prev) => ({
            total: Math.max(0, prev.total + summaryCountsUpdate.activeDelta + summaryCountsUpdate.inactiveDelta),
            active: Math.max(0, prev.active + summaryCountsUpdate.activeDelta),
            inactive: Math.max(0, prev.inactive + summaryCountsUpdate.inactiveDelta),
            night: Math.max(0, prev.night + summaryCountsUpdate.nightDelta),
        }));
    }, [summaryCountsUpdate?.version]);

    useEffect(() => {
        if (summaryMode === "date") {
            if (hasInvalidSearchDateRange(filtersRef.current, invalidDatesRef.current)) return;
            summaryDateRangeRef.current = JSON.stringify([filters.createdDateFrom, filters.createdDateTo]);
        }
        const fetchSummaryCounts = async () => {
            try {
                const { data } = summaryMode === "date"
                    ? await getShiftSummary(filters.createdDateFrom, filters.createdDateTo) : await getShiftSummary();
                setCounts({ total: data?.total ?? 0, active: data?.active ?? 0, inactive: data?.inactive ?? 0, night: data?.nightShift ?? 0 });
            } catch (error) {
                console.error("Failed to fetch shift analytics:", error);
            }
        };
        void fetchSummaryCounts();
    }, [summaryCountsRefresh, summaryMode, summaryRefreshKey]);

    const handleSearch = (searchData: Record<string, any>) => {
        setSearchParams(searchData);
        setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
    };

    const searchIfChanged = (nextFilters: SearchData) => {
        if (!nextFilters.searchText) {
            previousSearchRef.current = {
                formData: { ...filtersRef.current, shiftType: [...filtersRef.current.shiftType] }, filters: { ...nextFilters }
            };
        }
        const key = JSON.stringify(nextFilters);
        if (lastSearchRef.current === key) return;
        lastSearchRef.current = key;
        handleSearch(nextFilters);
    };

    const handleApplyFilters = () => {
        if (hasInvalidSearchDateRange(filtersRef.current, invalidDatesRef.current)) return;
        searchIfChanged(buildShiftSearchFilters(filtersRef.current, "date"));
        refreshDateSummaryIfNeeded(filtersRef.current);
        setShowMoreFilters(false);
    };

    const handleResetFilters = () => {
        const resetData = { ...initialFormData, createdDateFrom: getDate(7), createdDateTo: getDate() };
        setInvalidRange({ createdDateFrom: false, createdDateTo: false });
        setFormFilters(resetData);
        setShowMoreFilters(false);
        searchIfChanged(buildShiftSearchFilters(resetData, summaryMode));
        refreshDateSummaryIfNeeded(resetData);
    };

    const handleRemoveFilter = (key: string, value?: string) => {
        const currentFilters = buildShiftSearchFilters(filtersRef.current, "date");
        if (key === "searchText" && lastSearchRef.current === JSON.stringify(currentFilters)) {
            const previous = previousSearchRef.current;
            setFormFilters({ ...previous.formData, shiftType: [...previous.formData.shiftType] });
            lastSearchRef.current = JSON.stringify(previous.filters);
            handleSearch({ ...previous.filters });
            return;
        }
        const nextFormData = removeSearchFilter(filtersRef.current, initialFormData, key, value);
        setFormFilters(nextFormData);
        if (key !== "searchText")
            searchIfChanged(buildShiftSearchFilters(nextFormData, "date"));
    };

    const handleSummaryModeChange = (mode: "beginning" | "date") => {
        if (mode === "date" && hasInvalidSearchDateRange(filtersRef.current, invalidDatesRef.current)) return;
        setSummaryMode(mode);
        const nextData = { ...filtersRef.current, searchText: "", status: true, nightShift: "all", shiftType: [] };
        setFormFilters(nextData);
        searchIfChanged(buildShiftSearchFilters(nextData, mode));
    };

    const handleSummaryClick = (filter: SummaryFilter) => {
        if (summaryMode === "date" && hasInvalidSearchDateRange(filtersRef.current, invalidDatesRef.current)) return;
        const nextFormData = {
            ...filtersRef.current, searchText: "", shiftType: [],
            status: filter === "active" ? true : filter === "inactive" ? false : null,
            nightShift: filter === "night" ? "true" : "all",
        };
        setFormFilters(nextFormData);
        searchIfChanged(buildShiftSearchFilters(nextFormData, summaryMode));
    };

    const handleReload = () => {
        const resetData = { ...initialFormData, createdDateFrom: getDate(7), createdDateTo: getDate() };
        setSearchParams({ status: true });
        setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
        setSummaryMode("beginning");
        setInvalidRange({ createdDateFrom: false, createdDateTo: false });
        setFormFilters(resetData);
        setShowMoreFilters(false);
        lastSearchRef.current = JSON.stringify({ status: true });
        previousSearchRef.current = { formData: { ...resetData }, filters: { status: true } };
        setSummaryCountsRefresh((prev) => prev + 1);
        window.dispatchEvent(new Event("shift-notification-update"));
    };

    const handleFormSuccess = async (message: string, changes?: { statusChanged: boolean; nightShiftChanged: boolean; restored: boolean }, updatedData?: Record<string, unknown>) => {
        const currentEditId = editShiftId;
        setShowForm(false);
        setEditShiftId(null);
        if (message === "No changes detected.") {
            await showTimedAlert("Info!", message, "success");
            return;
        }
        window.dispatchEvent(new Event("shift-notification-update"));
        if (currentEditId === null) {
            await fetchShifts();
            setSummaryCountsRefresh((prev) => prev + 1);
        } else if (updatedData) {
            const previousShift = shifts.find((shift) => shift.id === currentEditId);
            if (previousShift) {
                const updatedShift = {
                    ...previousShift, ...updatedData,
                    isDeleted: updatedData.status === true ? false : previousShift.isDeleted
                } as ShiftResponse;
                dispatch(setShifts(shifts.map((shift) => shift.id === currentEditId ? updatedShift : shift)
                    .filter((shift) => matchesStatusFilter(shift.status))));
                dispatch(invalidateShiftById(currentEditId));
                await fetchShifts();
                if (changes) {
                    const activeDelta = Number(updatedShift.status) - Number(previousShift.status);
                    const inactiveDelta = Number(!updatedShift.status) - Number(!previousShift.status);
                    const nightDelta = Number(updatedShift.nightShift) - Number(previousShift.nightShift);
                    if (activeDelta !== 0 || inactiveDelta !== 0 || nightDelta !== 0) {
                        setSummaryCountsUpdate((prev) => ({
                            ...prev,
                            version: prev.version + 1,
                            totalDelta: 0,
                            activeDelta,
                            inactiveDelta,
                            nightDelta
                        }));
                    }
                }
            }
        }
        await showTimedAlert("Success!", message, "success");
    };

    const handleConfirmDelete = async () => {
        if (!shiftToDelete) return;
        const deletedShift = shiftToDelete;
        setShiftToDelete(null);
        try {
            await deleteShift(deletedShift.id);
            window.dispatchEvent(new Event("shift-notification-update"));
            dispatch(setShifts(
                shifts.map((item) => item.id === deletedShift.id ? { ...item, status: false } : item)
                    .filter((item) => matchesStatusFilter(item.status))
            ));
            if (deletedShift.status) {
                setSummaryCountsUpdate((prev) => ({
                    ...prev,
                    version: prev.version + 1,
                    totalDelta: 0,
                    activeDelta: -1,
                    inactiveDelta: 1,
                    nightDelta: 0,
                }));
            }
            await showTimedAlert("Success!", "Shift deactivated successfully.", "success");
        } catch {
            await showTimedAlert("Error!", "Failed to deactivate shift.", "error");
        }
    };

    const optionsData = buildShiftOptionsData(dropdownOptions);
    const editShift = editShiftId !== null ? shifts.find((shift) => shift.id === editShiftId) ?? null : null;
    const pagination: MRT_PaginationState = { pageIndex: paginationModel.page, pageSize: paginationModel.pageSize };
    const sorting: MRT_SortingState = sortModel.map((item) => ({ id: item.field, desc: item.sort === "desc" }));

    const columns: MRT_ColumnDef<ShiftResponse>[] = shiftMasterColumns.map((column) => ({
        ...column,
        Cell: column.accessorKey === "shiftCode"
            ? ({ row }) =>
                <ShiftCodeButton
                    code={row.original.shiftCode}
                    onClick={() => setHistoryTarget({ id: row.original.id, code: row.original.shiftCode ?? "" })}
                />
            : ({ row }) => renderShiftValue(row.original, column.accessorKey as keyof ShiftResponse),
    }));

    const mainServerSide = {
        rowCount: totalRows, pagination, sorting,
        onPaginationChange: (updater: MRT_PaginationState | ((old: MRT_PaginationState) => MRT_PaginationState)) => {
            const next = typeof updater === "function" ? updater(pagination) : updater;
            setPaginationModel({ page: next.pageIndex, pageSize: next.pageSize });
        },
        onSortingChange: (updater: MRT_SortingState | ((old: MRT_SortingState) => MRT_SortingState)) => {
            const next = typeof updater === "function" ? updater(sorting) : updater;
            setSortModel(next.map((item) => ({ field: item.id, sort: item.desc ? "desc" : "asc" })));
        },
    };

    const renderRowActions = (shift: ShiftResponse) => (
        <Box
            className="shift-table-actions"
            sx={{ display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 0.5 }}
        >
            {role === "ADMIN" && (
                <>
                    {shift.status && !shift.isDeleted && (
                        <Tooltip title="Delete">
                            <IconButton
                                size="small"
                                className="shift-delete-button"
                                onClick={() => setShiftToDelete(shift)}
                            >
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                    <Tooltip title="Edit">
                        <IconButton
                            size="small"
                            className="shift-edit-button"
                            onClick={() => { setEditShiftId(shift.id); setShowForm(true); }}>
                            <EditIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </>
            )}
            <Tooltip title="View">
                <IconButton
                    size="small"
                    className="shift-view-button"
                    onClick={() => setHistoryTarget({ id: shift.id, code: shift.shiftCode ?? "" })}>
                    <VisibilityIcon fontSize="small" />
                </IconButton>
            </Tooltip>
        </Box>
    );

    return (
        <Box className="dashboard-layout">
            <Sidebar
                activePage={activePage}
                onPageChange={(page) => {
                    if (page === "master" && activePage !== "master") {
                        setSearchParams({ status: true });
                        setPaginationModel({ page: 0, pageSize: 10 });
                    } 
                    onPageChange(page);
                }}
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />
            <Box
                component="main"
                className="dashboard-main"
                sx={{
                    ml: sidebarOpen ? "240px" : 0,
                    width: sidebarOpen ? "calc(100% - 240px)" : "100%",
                    transition: "all 0.3s ease"
                }}
            >
                <Header
                    username={username}
                    role={role}
                    anchorEl={profileAnchorEl}
                    onProfileClick={(e: MouseEvent<HTMLElement>) => setProfileAnchorEl(e.currentTarget)}
                    onProfileClose={() => setProfileAnchorEl(null)}
                    onLogout={onLogout}
                    onMenuClick={() => setSidebarOpen((prev) => !prev)}
                />
                <Box className="dashboard-content">
                    {activePage === "feedback-management" ? (
                        <FeedbackManagement />
                    ) : activePage === "feedback-activity" ? (
                        <FeedbackActivityBoard />
                    ) : activePage === "master" ? (
                        <>
                            <Paper elevation={0} className="shift-master-header">
                                <Box>
                                    <Typography
                                        variant="h5" sx={{ fontWeight: 800 }}>
                                        Shift Master
                                    </Typography>
                                    <Typography
                                        variant="body2"
                                        color="text.secondary">
                                        Manage shift details, operational status and records
                                    </Typography>
                                </Box>
                                <Tooltip title="Reload">
                                    <IconButton
                                        onClick={handleReload}>
                                        <RefreshIcon />
                                    </IconButton>
                                </Tooltip>
                            </Paper>
                            <ShiftSearchForm
                                filters={filters} setFilters={setFilters}
                                setInvalidDates={setInvalidDates}
                                onApply={handleApplyFilters}
                                onReset={handleResetFilters}
                                onClearSearch={() => handleRemoveFilter("searchText")}
                                showMoreFilters={showMoreFilters}
                                setShowMoreFilters={setShowMoreFilters}
                                optionsData={optionsData}
                                renderBelowFilters={
                                    <Box sx={{ minWidth: 0 }}>
                                        <Box className="shift-summary-tabs">
                                            <Button
                                                onClick={() => handleSummaryModeChange("beginning")}
                                                className={`shift-summary-tab ${summaryMode === "beginning" ? "shift-summary-tab--active" : ""}`}>
                                                Since Beginning
                                            </Button>
                                            <Button
                                                onClick={() => handleSummaryModeChange("date")}
                                                className={`shift-summary-tab ${summaryMode === "date" ? "shift-summary-tab--active" : ""}`}>
                                                By Chosen Date
                                            </Button>
                                        </Box>
                                        <DashboardStatTiles
                                            variant="summary"
                                            total={counts.total}
                                            active={counts.active}
                                            inactive={counts.inactive}
                                            night={counts.night}
                                            onTileClick={(type) => handleSummaryClick(type === "total" ? "all" : type)}
                                        />
                                    </Box>
                                }
                                renderChips={(chips: ActiveFilterChip[]) =>
                                    <ShiftActiveFiltersBar
                                        chips={chips}
                                        totalRows={totalRows}
                                        onRemove={handleRemoveFilter}
                                    />
                                }
                            />
                            <Box
                                className="shift-table-card"
                                sx={{ width: "100%", maxWidth: "100%", overflow: "hidden" }}
                            >
                                <Box className="shift-table-card-content">
                                    <Table<ShiftResponse>
                                        data={shifts}
                                        columns={columns}
                                        getRowId={(row) => String(row.id)}
                                        emptyMessage="No shifts found"
                                        enableRowActions
                                        renderRowActions={renderRowActions}
                                        serverSide={mainServerSide}
                                    />
                                </Box>
                            </Box>
                            {historyTarget &&
                                <ShiftHistory
                                    shiftId={historyTarget.id}
                                    shiftCode={historyTarget.code}
                                    onClose={() => setHistoryTarget(null)}
                                />
                            }
                            <ShiftExcelPreviewDialog
                                open={excelDialogOpen}
                                onClose={() => setExcelDialogOpen(false)}
                                validRows={excelValidRows}
                                invalidRows={excelInvalidRows}
                                onSave={() => saveValidExcelRows(excelValidRows,
                                    setSummaryCountsUpdate,
                                    setExcelDialogOpen,
                                    setExcelValidRows, setExcelInvalidRows,
                                    fetchShifts, showTimedAlert)}
                            />
                            <ShiftDeleteDialog
                                shift={shiftToDelete}
                                onCancel={() => setShiftToDelete(null)}
                                onConfirm={handleConfirmDelete}
                            />
                        </>
                    ) : <Dashboard />}
                </Box>
                {activePage === "master" && !showForm && (
                    <ShiftFabMenu
                        hovered={fabHovered}
                        setHovered={setFabHovered}
                        menuAnchor={downloadMenuAnchor}
                        onOpenMenu={(e) => setDownloadMenuAnchor(e.currentTarget)}
                        onCloseMenu={() => setDownloadMenuAnchor(null)}
                        onExport={() => {
                            void exportShiftsToExcel(shifts, () =>
                                setDownloadMenuAnchor(null),
                                showTimedAlert);
                        }}
                        onDownloadTemplate={() => {
                            void downloadShiftExcelTemplate(() =>
                                setDownloadMenuAnchor(null),
                                showTimedAlert);
                        }}
                        fileInputRef={excelFileInputRef}
                        onFileChange={(e: ChangeEvent<HTMLInputElement>) => {
                            void processSelectedExcelFile(e, setExcelValidRows,
                                setExcelInvalidRows,
                                setExcelDialogOpen,
                                showTimedAlert);
                        }}
                        onAdd={() => { setEditShiftId(null); setShowForm(true); }}
                    />
                )}
                {activePage === "master" && (
                    <Drawer
                        anchor="right"
                        open={showForm}
                        onClose={() => {
                            setShowForm(false);
                            setEditShiftId(null);
                        }}
                        className="shift-form-drawer"
                    >
                        <div className="shift-form-drawer-content">
                            {editShiftId === null
                                ? <ShiftForm
                                    onError={(msg) => void showTimedAlert("Error!", msg, "error")}
                                    onSuccess={handleFormSuccess}
                                    onBack={() => { setShowForm(false); setEditShiftId(null); }}
                                    optionsData={optionsData}
                                />
                                : <EditForm
                                    key={editShift?.id ?? "closed"}
                                    shift={editShift}
                                    onError={(msg) => void showTimedAlert("Error!", msg, "error")}
                                    onSuccess={handleFormSuccess}
                                    onBack={() => { setShowForm(false); setEditShiftId(null); }}
                                    optionsData={optionsData}
                                />}
                        </div>
                    </Drawer>
                )}
            </Box>
        </Box>
    );
}
export default Activityboard;
