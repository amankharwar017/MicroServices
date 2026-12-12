import { useState, useEffect, useRef } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import type { GridSortModel } from "@mui/x-data-grid";
import { Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Drawer, Grid, IconButton, Tooltip, Typography, Menu, MenuItem, Paper } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import NightlightIcon from "@mui/icons-material/Nightlight";
import FilterListIcon from "@mui/icons-material/FilterList";
import { useDispatch, useSelector } from "react-redux";
import type { MRT_ColumnDef, MRT_PaginationState, MRT_SortingState } from "material-react-table";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import Table from "../../components/Table";
import ShiftForm from "./add-form.";
import EditForm from "./update-form";
import Dashboard from "./shift-dashboard";
import ShiftSearchForm from "./shift-search-filter";
import { searchShifts, deleteShift, getShiftSummary } from "../shift-api";
import { buildShiftSearchFilters, createInitialSearchFormData, getDate,hasInvalidSearchDateRange, removeSearchFilter, type ActiveFilterChip, type SearchData, type ShiftSearchFormData,} from "../filterUtils";
import { renderShiftValue, ShiftCodeButton } from "../shift-utils";
import type { ShiftResponse, DropdownOptionResponse } from "../../types/shift";
import type { AppDispatch, RootState } from "../../redux/store";
import { setShifts } from "../../redux/shiftSlice";
import RefreshIcon from "@mui/icons-material/Refresh";
import Swal from "sweetalert2";
import ShiftHistory from "./shift-history";
import { buildInvalidExcelPreviewRows, downloadShiftExcelTemplate, excelPreviewColumns, exportShiftsToExcel, getInvalidExcelPreviewColumns, processSelectedExcelFile, saveValidExcelRows } from "../shift-excel";
import type { ExcelInvalidRow } from "../shift-excel";
import { fetchShiftDropdownOptions, selectFreshDropdownOptions, invalidateShiftById } from "../../redux/cacheSlice";

const showTimedAlert = (title: string, text: string, icon: "success" | "error") => 
                         Swal.fire({ title, text, icon, timer: 2000, timerProgressBar: true, 
                         showConfirmButton: false, heightAuto: false, didOpen: (popup) => popup.parentElement!.style.zIndex = "20000" }
                        );

const shiftColumns: MRT_ColumnDef<ShiftResponse>[] = [
    { accessorKey: "shiftCode", header: "Shift Code", size: 150, enableSorting: true },
    { accessorKey: "shiftName", header: "Shift Name", size: 150, enableSorting: true },
    { accessorKey: "shiftType", header: "Shift Type", size: 150, enableSorting: false },
    { accessorKey: "startTime", header: "Start Time", size: 150, enableSorting: false },
    { accessorKey: "endTime", header: "End Time", size: 150, enableSorting: false },
    { accessorKey: "workingHours", header: "Working Hours", size: 150, enableSorting: false },
    { accessorKey: "nightShift", header: "Night Shift", size: 150, enableSorting: false },
    { accessorKey: "overtimeAllowed", header: "Overtime", size: 150, enableSorting: false },
    { accessorKey: "status", header: "Status", size: 150, enableSorting: false },
    { accessorKey: "createdAt", header: "Created On", size: 150, enableSorting: false },
    { accessorKey: "updatedAt", header: "Updated On", size: 150, enableSorting: false }
];

type PageType = "dashboard" | "master";

function Activityboard({ activePage, onPageChange, username, role, onLogout }: { activePage: PageType; onPageChange: (page: PageType) => void; username: string; role: string; onLogout: () => void; }) {
    const dispatch = useDispatch<AppDispatch>();
    const dropdownOptions = useSelector(selectFreshDropdownOptions);
    const shifts = useSelector<RootState, ShiftResponse[]>((state) => state.shift.shifts);
    const [showForm, setShowForm] = useState(false);
    const [editShiftId, setEditShiftId] = useState<number | null>(null);
    const [searchParams, setSearchParams] = useState<Record<string, any>>({ status: true });
    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
    const [sortModel, setSortModel] = useState<GridSortModel>([{ field: "id", sort: "desc" }]);
    const [totalRows, setTotalRows] = useState(0);
    const [summaryCountsRefresh, setSummaryCountsRefresh] = useState(0);
    const [summaryCountsUpdate, setSummaryCountsUpdate] = useState({ version: 0, totalDelta: 0, activeDelta: 0, inactiveDelta: 0, nightDelta: 0 });
    const [showMoreFilters, setShowMoreFilters] = useState(false);
    const [totalShifts, setTotalShifts] = useState(0);
    const [activeShifts, setActiveShifts] = useState(0);
    const [inactiveShifts, setInactiveShifts] = useState(0);
    const [nightShifts, setNightShifts] = useState(0);
    const [summaryMode, setSummaryMode] = useState<"beginning" | "date">("beginning");
    const [summaryRefreshKey, setSummaryRefreshKey] = useState(0);
    const initialFormData = createInitialSearchFormData();
    const [filters, setFilters] = useState<ShiftSearchFormData>(initialFormData);
    const [invalidDates, setInvalidDates] = useState({ createdDateFrom: false, createdDateTo: false });
    const filtersRef = useRef(filters);
    filtersRef.current = filters;
    const invalidDatesRef = useRef(invalidDates);
    invalidDatesRef.current = invalidDates;
    const previousSearchRef = useRef<{ formData: ShiftSearchFormData; filters: SearchData }>({
        formData: { ...initialFormData },
        filters: { status: true },
    });
    const lastSearchRef = useRef<string | null>(null);
    const summaryDateRangeRef = useRef<string | null>(null);
    const [historyShiftId, setHistoryShiftId] = useState<number | null>(null);
    const [historyShiftCode, setHistoryShiftCode] = useState("");
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [shiftToDelete, setShiftToDelete] = useState<ShiftResponse | null>(null);
    const excelFileInputRef = useRef<HTMLInputElement>(null);
    const [excelDialogOpen, setExcelDialogOpen] = useState(false);
    const [excelValidRows, setExcelValidRows] = useState<Record<string, unknown>[]>([]);
    const [excelInvalidRows, setExcelInvalidRows] = useState<ExcelInvalidRow[]>([]);
    const [downloadMenuAnchor, setDownloadMenuAnchor] = useState<HTMLElement | null>(null);
    const [fabHovered, setFabHovered] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [profileAnchorEl, setProfileAnchorEl] = useState<HTMLElement | null>(null);

    const handleProfileClick = (event: MouseEvent<HTMLElement>) => setProfileAnchorEl(event.currentTarget);
    const handleProfileClose = () => setProfileAnchorEl(null);

    const fetchShifts = async () => {
        try {
            const sort = sortModel.length > 0 ? `${sortModel[0].field},${sortModel[0].sort}` : "id,asc";
            const filters = { ...searchParams };
            const response = await searchShifts(filters, paginationModel.page, paginationModel.pageSize, sort);
            dispatch(setShifts(response.data?.content ?? []));
            setTotalRows(response.data?.totalElements ?? 0);
        } catch (error) {
            console.error("Failed to fetch shifts:", error);
        }
    };

    useEffect(() => {
        void dispatch(fetchShiftDropdownOptions());
    }, [dispatch]);

    const mapOptions = (options: DropdownOptionResponse[] = []) =>
        options.map((option) => ({ label: option.name === "ALL" ? "All" : option.name, value: option.name }));
    const toBoolOptions = (options: DropdownOptionResponse[] | undefined, trueValue: string) =>
        mapOptions(options).map((option) => ({ ...option, value: option.value.toLowerCase() === trueValue ? "true" : "false" }));

    const optionsData = {
        shiftTypeOptions: mapOptions(dropdownOptions?.shiftTypes),
        dayOptions: mapOptions(dropdownOptions?.applicableDays),
        overtimeOptions: toBoolOptions(dropdownOptions?.overtimeOptions, "yes"),
        nightShiftOptions: toBoolOptions(dropdownOptions?.nightShiftOptions, "yes"),
        weeklyOffOptions: toBoolOptions(dropdownOptions?.weeklyOffOptions, "yes"),
        statusOptions: toBoolOptions(dropdownOptions?.statusOptions, "active"),
    };

    useEffect(() => {
        if (activePage === "master") {
            fetchShifts();
        }
    }, [activePage, paginationModel, sortModel, searchParams]);

    const handleAddShift = () => {
        setEditShiftId(null);
        setShowForm(true);
    };

    const handleEdit = (shiftId: number) => {
        setEditShiftId(shiftId);
        setShowForm(true);
    };

    const handleViewHistory = (shiftId: number) => {
        const selectedShiftRow = shifts.find((shift) => shift.id === shiftId);
        setHistoryShiftCode(selectedShiftRow?.shiftCode ?? "");
        setHistoryShiftId(shiftId);
    };

    const handleBackToList = () => { setShowForm(false); setEditShiftId(null); };
    const handleFormError = (message: string) => { void showTimedAlert("Error!", message, "error"); };
    const refreshSummaryCards = () => { setSummaryCountsRefresh((previous) => previous + 1); };

    const handlePageChange = (page: PageType) => {
        if (page === "master" && activePage !== "master") {
            setSearchParams({ status: true });
            setPaginationModel({ page: 0, pageSize: 10 });
        }
        onPageChange(page);
    };

    const handleFormSuccess = async (
        message: string,
        changes?: { statusChanged: boolean; nightShiftChanged: boolean; restored: boolean; },
        updatedData?: Record<string, unknown>) => {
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
            refreshSummaryCards();
        } else if (updatedData) {
            const previousShift = shifts.find((shift) => shift.id === currentEditId);
            if (previousShift) {
                const updatedShift = { ...previousShift, ...updatedData, isDeleted: updatedData.status === true ? false : previousShift.isDeleted } as ShiftResponse;
                const updatedShifts = shifts.map((shift) => shift.id === currentEditId ? updatedShift : shift).filter((shift) =>
                    searchParams.status === true ? shift.status === true : searchParams.status === false ? shift.status === false : true);
                dispatch(setShifts(updatedShifts));
                dispatch(invalidateShiftById(currentEditId));
                await fetchShifts();
                if (changes) {
                    const activeDelta = Number(updatedShift.status) - Number(previousShift.status);
                    const inactiveDelta = Number(!updatedShift.status) - Number(!previousShift.status);
                    const nightDelta = Number(updatedShift.nightShift) - Number(previousShift.nightShift);
                    if (activeDelta !== 0 || inactiveDelta !== 0 || nightDelta !== 0) {
                        setSummaryCountsUpdate((previous) => ({ ...previous, version: previous.version + 1, totalDelta: 0, activeDelta, inactiveDelta, nightDelta }));
                    }
                }
            }
        }
        await showTimedAlert("Success!", message, "success");
    };


    const handleDelete = async (shift?: ShiftResponse, action?: "confirm" | "cancel") => {
        if (action === "cancel") {
            setDeleteDialogOpen(false);
            setShiftToDelete(null);
            return;
        }
        if (action === "confirm") {
            if (!shiftToDelete) return;
            const deletedShift = shiftToDelete;
            const selectedShiftId = deletedShift.id;
            setDeleteDialogOpen(false);
            setShiftToDelete(null);
            try {
                await deleteShift(selectedShiftId);
                window.dispatchEvent(new Event("shift-notification-update"));
                const updatedShifts = shifts.map((item) => item.id === selectedShiftId ?
                    { ...item, status: false } : item).filter((item) => searchParams.status === true ?
                        item.status === true : searchParams.status === false ? item.status === false : true);
                dispatch(setShifts(updatedShifts));
                if (deletedShift.status) {
                    setSummaryCountsUpdate((previous) => ({
                        ...previous,
                        version: previous.version + 1,
                        totalDelta: 0,
                        activeDelta: -1,
                        inactiveDelta: 1,
                        nightDelta: 0
                    }));
                }
                await showTimedAlert("Success!", "Shift deactivated successfully.", "success");
            } catch (error) {
                await showTimedAlert("Error!", "Failed to deactivate shift.", "error");
            }
            return;
        }
        if (shift) {
            setShiftToDelete(shift);
            setDeleteDialogOpen(true);
        }
    };

    const handleSearch = (searchData: Record<string, any>) => {
        setSearchParams(searchData);
        setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
    };

    const searchIfChanged = (nextFilters: SearchData) => {
        if (!nextFilters.searchText) {
            previousSearchRef.current = {
                formData: { ...filtersRef.current, shiftType: [...filtersRef.current.shiftType] },
                filters: { ...nextFilters },
            };
        }
        const key = JSON.stringify(nextFilters);
        if (lastSearchRef.current === key) return;
        lastSearchRef.current = key;
        handleSearch(nextFilters);
    };

    useEffect(() => {
        if (!summaryCountsUpdate || summaryCountsUpdate.version === 0) return;
        setActiveShifts((count) => Math.max(0, count + summaryCountsUpdate.activeDelta));
        setInactiveShifts((count) => Math.max(0, count + summaryCountsUpdate.inactiveDelta));
        setNightShifts((count) => Math.max(0, count + summaryCountsUpdate.nightDelta));
        setTotalShifts((count) => Math.max(0, count + summaryCountsUpdate.activeDelta + summaryCountsUpdate.inactiveDelta));
    }, [summaryCountsUpdate?.version]);

    useEffect(() => {
        if (summaryMode === "date") {
            if (hasInvalidSearchDateRange(filtersRef.current, invalidDatesRef.current)) return;
            summaryDateRangeRef.current = JSON.stringify([filters.createdDateFrom, filters.createdDateTo]);
        }
        const fetchSummaryCounts = async () => {
            try {
                const response = summaryMode === "date"
                    ? await getShiftSummary(filters.createdDateFrom, filters.createdDateTo)
                    : await getShiftSummary();
                setTotalShifts(response.data?.total ?? 0);
                setActiveShifts(response.data?.active ?? 0);
                setInactiveShifts(response.data?.inactive ?? 0);
                setNightShifts(response.data?.nightShift ?? 0);
            } catch (error) {
                console.error("Failed to fetch shift analytics:", error);
            }
        };
        void fetchSummaryCounts();
    }, [summaryCountsRefresh, summaryMode, summaryRefreshKey]);

    const handleApplyFilters = () => {
        if (hasInvalidSearchDateRange(filtersRef.current, invalidDatesRef.current)) return;
        searchIfChanged(buildShiftSearchFilters(filtersRef.current, "date"));
        if (summaryMode === "date") {
            const currentDateRange = JSON.stringify([filtersRef.current.createdDateFrom, filtersRef.current.createdDateTo]);
            if (summaryDateRangeRef.current !== currentDateRange) {
                setSummaryRefreshKey((prev) => prev + 1);
            }
        }
        setShowMoreFilters(false);
    };

    const handleResetFilters = () => {
        const resetData = { ...initialFormData, createdDateFrom: getDate(7), createdDateTo: getDate() };
        const resetFilters = buildShiftSearchFilters(resetData, summaryMode);
        invalidDatesRef.current = { createdDateFrom: false, createdDateTo: false };
        setInvalidDates({ createdDateFrom: false, createdDateTo: false });
        filtersRef.current = resetData;
        setFilters(resetData);
        setShowMoreFilters(false);
        searchIfChanged(resetFilters);
        if (summaryMode === "date") {
            const resetDateRange = JSON.stringify([resetData.createdDateFrom, resetData.createdDateTo]);
            if (summaryDateRangeRef.current !== resetDateRange) {
                setSummaryRefreshKey((prev) => prev + 1);
            }
        }
    };

    const handleRemoveFilter = (key: string, value?: string) => {
        const currentFilters = buildShiftSearchFilters(filtersRef.current, "date");
        const searchWasApplied = key === "searchText" && lastSearchRef.current === JSON.stringify(currentFilters);
        if (key === "searchText" && searchWasApplied) {
            const previous = previousSearchRef.current;
            const restoredFormData = { ...previous.formData, shiftType: [...previous.formData.shiftType] };
            filtersRef.current = restoredFormData;
            setFilters(restoredFormData);
            lastSearchRef.current = JSON.stringify(previous.filters);
            handleSearch({ ...previous.filters });
            return;
        }
        const nextFormData = removeSearchFilter(filtersRef.current, initialFormData, key, value);
        filtersRef.current = nextFormData;
        setFilters(nextFormData);
        if (key !== "searchText") {
            searchIfChanged(buildShiftSearchFilters(nextFormData, "date"));
        }
    };

    const handleSummaryModeChange = (mode: "beginning" | "date") => {
        if (mode === "date" && hasInvalidSearchDateRange(filtersRef.current, invalidDatesRef.current)) return;
        setSummaryMode(mode);
        const nextData = { ...filtersRef.current, searchText: "", status: true, nightShift: "all", shiftType: [] };
        filtersRef.current = nextData;
        setFilters(nextData);
        searchIfChanged(buildShiftSearchFilters(nextData, mode));
    };

    const handleSummaryClick = (filter: "all" | "active" | "inactive" | "night") => {
        if (summaryMode === "date" && hasInvalidSearchDateRange(filtersRef.current, invalidDatesRef.current)) return;
        const nextFormData = {
            ...filtersRef.current,
            searchText: "",
            shiftType: [],
            status: filter === "active" ? true : filter === "inactive" ? false : null,
            nightShift: filter === "night" ? "true" : "all",
        };
        filtersRef.current = nextFormData;
        setFilters(nextFormData);
        searchIfChanged(buildShiftSearchFilters(nextFormData, summaryMode));
    };

    const handleReload = () => {
        const resetData = { ...initialFormData, createdDateFrom: getDate(7), createdDateTo: getDate() };
        setSearchParams({ status: true });
        setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
        setSummaryMode("beginning");
        invalidDatesRef.current = { createdDateFrom: false, createdDateTo: false };
        setInvalidDates({ createdDateFrom: false, createdDateTo: false });
        filtersRef.current = resetData;
        setFilters(resetData);
        setShowMoreFilters(false);
        lastSearchRef.current = JSON.stringify({ status: true });
        previousSearchRef.current = { formData: { ...resetData }, filters: { status: true } };
        refreshSummaryCards();
        window.dispatchEvent(new Event("shift-notification-update"));
    };

    const handleCloseHistory = () => {
        setHistoryShiftId(null);
        setHistoryShiftCode("");
    };

    const handleDownloadMenuOpen = (event: MouseEvent<HTMLElement>) => setDownloadMenuAnchor(event.currentTarget);
    const handleDownloadMenuClose = () => setDownloadMenuAnchor(null);

    const handleDownloadExcel = async () => {
        await exportShiftsToExcel(shifts, handleDownloadMenuClose, showTimedAlert);
    };

    const handleDownloadTemplate = async () => {
        await downloadShiftExcelTemplate(handleDownloadMenuClose, showTimedAlert);
    };

    const handleSelectExcelFile = async (event: ChangeEvent<HTMLInputElement>) => {
        await processSelectedExcelFile(event, setExcelValidRows, setExcelInvalidRows, setExcelDialogOpen, showTimedAlert);
    };

    const handleSaveExcelRows = async () => {
        await saveValidExcelRows(excelValidRows, setSummaryCountsUpdate, setExcelDialogOpen, setExcelValidRows, setExcelInvalidRows, fetchShifts, showTimedAlert);
    };
    const editShift = editShiftId !== null ? shifts.find((shift) => shift.id === editShiftId) ?? null : null;
    const pagination: MRT_PaginationState = { pageIndex: paginationModel.page, pageSize: paginationModel.pageSize };
    const sorting: MRT_SortingState = sortModel.map((item) => ({ id: item.field, desc: item.sort === "desc" }));
    const columns: MRT_ColumnDef<ShiftResponse>[] = shiftColumns.map((column) => ({
        ...column,
        Cell: column.accessorKey === "shiftCode"
            ? ({ row }) => <ShiftCodeButton code={row.original.shiftCode} onClick={() => handleViewHistory(row.original.id)} />
            : ({ row }) => renderShiftValue(row.original, column.accessorKey as keyof ShiftResponse),
    }));
    const mainServerSide = {
        rowCount: totalRows,
        pagination,
        sorting,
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
        <Box className="shift-table-actions" sx={{ display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 0.5 }}>
            {role === "ADMIN" && (
                <>
                    {shift.status && !shift.isDeleted && (
                        <Tooltip title="Delete">
                            <IconButton size="small" className="shift-delete-button" onClick={() => handleDelete(shift)}>
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                    <Tooltip title="Edit">
                        <IconButton size="small" className="shift-edit-button" onClick={() => handleEdit(shift.id)}>
                            <EditIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </>
            )}
            <Tooltip title="View">
                <IconButton size="small" className="shift-view-button" onClick={() => handleViewHistory(shift.id)}>
                    <VisibilityIcon fontSize="small" />
                </IconButton>
            </Tooltip>
        </Box>
    );
    const invalidPreviewRows = buildInvalidExcelPreviewRows(excelInvalidRows);
    const invalidPreviewColumns = getInvalidExcelPreviewColumns();
    return (<>
        <Box className="dashboard-layout">
            <Sidebar
                activePage={activePage}
                onPageChange={handlePageChange}
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />
            <Box component="main" className="dashboard-main" sx={{ ml: sidebarOpen ? "240px" : 0, width: sidebarOpen ? "calc(100% - 240px)" : "100%", transition: "all 0.3s ease" }}>
                <Header
                    username={username}
                    role={role} anchorEl={profileAnchorEl}
                    onProfileClick={handleProfileClick}
                    onProfileClose={handleProfileClose}
                    onLogout={onLogout}
                    onMenuClick={() => setSidebarOpen((previous) => !previous)}
                />
                <Box className="dashboard-content">
                    {activePage === "master" ? (
                        <>
                            <Paper elevation={0} className="shift-master-header">
                                <Box>
                                    <Typography variant="h5" sx={{ fontWeight: 800 }}>Shift Master</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Manage shift details, operational status and records
                                    </Typography>
                                </Box>
                                <Tooltip title="Reload">
                                    <IconButton onClick={handleReload}>
                                        <RefreshIcon />
                                    </IconButton>
                                </Tooltip>
                            </Paper>
                            <ShiftSearchForm
                                filters={filters}
                                setFilters={setFilters}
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
                                            <Button onClick={() => handleSummaryModeChange("beginning")} className={`shift-summary-tab ${summaryMode === "beginning" ? "shift-summary-tab--active" : ""}`}>Since Beginning</Button>
                                            <Button onClick={() => handleSummaryModeChange("date")} className={`shift-summary-tab ${summaryMode === "date" ? "shift-summary-tab--active" : ""}`}>By Chosen Date</Button>
                                        </Box>
                                        <Grid container spacing={1} sx={{ marginBottom: 1 }}>
                                            {[
                                                { title: "Total Shifts", value: totalShifts, icon: <AccessTimeIcon />, className: "summary-total", filter: "all" as const },
                                                { title: "Active Shifts", value: activeShifts, icon: <CheckCircleIcon />, className: "summary-active", filter: "active" as const },
                                                { title: "Inactive Shifts", value: inactiveShifts, icon: <CancelIcon />, className: "summary-inactive", filter: "inactive" as const },
                                                { title: "Night Shifts", value: nightShifts, icon: <NightlightIcon />, className: "summary-night", filter: "night" as const }
                                            ].map((card) => (
                                                <Grid size={{ xs: 12, sm: 6, md: 6 }} key={card.title}>
                                                    <Card elevation={0} className={`summary-card ${card.className}`} onClick={() => handleSummaryClick(card.filter)} sx={{ cursor: "pointer" }}>
                                                        <CardContent>
                                                            <Box className="summary-card-content">
                                                                <Box>
                                                                    <Typography variant="body2" className="summary-card-title">{card.title}</Typography>
                                                                    <Typography variant="h4" className="summary-card-value">{card.value}</Typography>
                                                                </Box>
                                                                <Box className="summary-card-icon">{card.icon}</Box>
                                                            </Box>
                                                        </CardContent>
                                                    </Card>
                                                </Grid>
                                            ))}
                                        </Grid>
                                    </Box>
                                }
                                renderChips={(chips: ActiveFilterChip[]) => (
                                    <Box className="shift-active-filters-bar">
                                        <FilterListIcon sx={{ color: "#64748b", fontSize: 19 }} />
                                        <Typography sx={{ fontSize: "0.82rem", fontWeight: 700, color: "#334155" }}>Active Filters:</Typography>
                                        {chips.length === 0 ? (
                                            <Typography sx={{ fontSize: "0.8rem", color: "#64748b", fontStyle: "italic" }}>All records showing (No filters active)</Typography>
                                        ) : chips.map((filter, index) => (
                                            <Chip key={`${filter.key}-${filter.value}-${index}`} size="small" variant="outlined" label={`${filter.label}: ${filter.value}`} {...((filter.key === "createdDateFrom" || filter.key === "createdDateTo") ? {} : { onDelete: () => handleRemoveFilter(filter.key, filter.itemValue) })} sx={{ height: 25, fontSize: "0.73rem", backgroundColor: "#f8fafc", borderColor: "#cbd5e1", color: "#475569" }} />
                                        ))}
                                        <Typography sx={{ fontSize: "0.75rem", color: "#475569", whiteSpace: "nowrap", ml: "auto" }}>{totalRows} records found</Typography>
                                    </Box>
                                )}
                            />
                            <Box className="shift-table-card" sx={{ width: "100%", maxWidth: "100%", overflow: "hidden" }}>
                                <Box className="shift-table-card-content">
                                    <Table<ShiftResponse>
                                        data={shifts} columns={columns} getRowId={(row) => String(row.id)}
                                        recordCount={totalRows} countText={`Total: ${totalRows}`} emptyMessage="No shifts found"
                                        maxHeight="60vh" gridMode enableRowActions renderRowActions={renderRowActions}
                                        serverSide={mainServerSide}
                                    />
                                </Box>
                            </Box>
                            {historyShiftId !== null && 
                                  <ShiftHistory 
                                       shiftId={historyShiftId} 
                                       shiftCode={historyShiftCode} 
                                       onClose={handleCloseHistory} 
                                    />}
                            <Dialog
                                open={excelDialogOpen}
                                onClose={() => setExcelDialogOpen(false)}
                                fullWidth maxWidth="xl"
                                sx={{ "& .MuiDialog-paper": { borderRadius: 2, overflow: "hidden", maxHeight: "90vh", display: "flex" } }}
                            >
                                <DialogTitle sx={{ backgroundColor: "#111827", color: "#ffffff", fontWeight: 700, py: 2 }}
                                    >Excel Import Preview
                                </DialogTitle>
                                <DialogContent sx={{ p: 2.5, backgroundColor: "#ffffff", overflowY: "auto", flex: "1 1 auto", minHeight: 0 }}>
                                    <Typography variant="h6" sx={{ mb: 0, fontWeight: 700 }}>Valid Records ({excelValidRows.length})</Typography>
                                    <Table<Record<string, unknown>>
                                        data={excelValidRows}
                                        columns={excelPreviewColumns}
                                        getRowId={(row) => String(row.shiftCode ?? "")}
                                        emptyMessage="No valid records found"
                                        maxHeight="35vh"
                                        variant="preview"
                                    />
                                    <Typography variant="h6" sx={{ mt: 1, mb: 0, fontWeight: 700 }}>Invalid Records ({excelInvalidRows.length})</Typography>
                                    <Table<Record<string, unknown>>
                                        data={invalidPreviewRows} columns={invalidPreviewColumns}
                                        getRowId={(row) => String(row.rowNumber ?? "")}
                                        emptyMessage="No incorrect records found" maxHeight="35vh" variant="preview"
                                    />
                                </DialogContent>
                                <DialogActions sx={{ px: 2.5, py: 2, borderTop: "1px solid #e2e8f0", backgroundColor: "#ffffff", flexShrink: 0 }}>
                                    <Button
                                        variant="text"
                                        color="inherit"
                                        onClick={() => setExcelDialogOpen(false)}
                                    >Cancel
                                    </Button>
                                    <Button
                                        variant="contained"
                                        disabled={excelValidRows.length === 0}
                                        onClick={handleSaveExcelRows}
                                    >Save {excelValidRows.length} Valid Records
                                    </Button>
                                </DialogActions>
                            </Dialog>
                            <Dialog open={deleteDialogOpen} onClose={() => handleDelete(undefined, "cancel")} maxWidth="xs" fullWidth>
                                <DialogTitle>Confirm Delete</DialogTitle>
                                <DialogContent>
                                    <DialogContentText>Are you sure you want to delete shift
                                        <strong>{shiftToDelete?.shiftCode}</strong>
                                        ({shiftToDelete?.shiftName})?
                                    </DialogContentText>
                                </DialogContent>
                                <DialogActions sx={{ p: 2, gap: 1 }}>
                                    <Button 
                                        variant="outlined" 
                                        onClick={() => handleDelete(undefined, "cancel")}
                                    >Cancel
                                    </Button>
                                    <Button 
                                        variant="contained" 
                                        color="error" 
                                        onClick={() => handleDelete(undefined, "confirm")} autoFocus
                                        >Yes, Delete
                                    </Button>
                                </DialogActions>
                            </Dialog>
                        </>
                    ) : (
                        <Dashboard />
                    )}
                </Box>
                {activePage === "master" && !showForm && (
                    <Box onMouseEnter={() => setFabHovered(true)} onMouseLeave={() => setFabHovered(false)} className="shift-fab-wrap">
                        <Tooltip title="Download Excel" placement="left">
                            <IconButton aria-label="Download Excel" onClick={handleDownloadMenuOpen} className={`fab-action shift-fab-action shift-fab-action--download ${fabHovered ? "shift-fab-action--visible" : ""}`}>
                                <FileDownloadOutlinedIcon />
                            </IconButton>
                        </Tooltip>
                        <Menu anchorEl={downloadMenuAnchor} open={Boolean(downloadMenuAnchor)} onClose={handleDownloadMenuClose} anchorOrigin={{ vertical: "top", horizontal: "left" }} transformOrigin={{ vertical: "bottom", horizontal: "right" }}>
                            <MenuItem onClick={() => { handleDownloadMenuClose(); void handleDownloadExcel(); }}>Export All Shift Data</MenuItem>
                            <MenuItem onClick={handleDownloadTemplate}>Download Excel Template</MenuItem>
                        </Menu>
                        <input ref={excelFileInputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={handleSelectExcelFile} />
                        <Tooltip title="Upload Excel" placement="left">
                            <IconButton aria-label="Upload Excel" onClick={() => excelFileInputRef.current?.click()} className={`fab-action shift-fab-action shift-fab-action--upload ${fabHovered ? "shift-fab-action--visible" : ""}`}>
                                <FileUploadOutlinedIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Add Shift" placement="left">
                            <Button variant="contained" onClick={handleAddShift} className="dashboard-add-button shift-fab-add">
                                <AddIcon />
                            </Button>
                        </Tooltip>
                    </Box>
                )}
                {activePage === "master" && (
                    <Drawer
                        anchor="right"
                        open={showForm}
                        onClose={handleBackToList}
                        className="shift-form-drawer">
                        <div className="shift-form-drawer-content">
                            {editShiftId === null ?
                                <ShiftForm
                                    onError={handleFormError}
                                    onSuccess={handleFormSuccess}
                                    onBack={handleBackToList}
                                    optionsData={optionsData}
                                /> :
                                <EditForm
                                    key={editShift?.id ?? "closed"}
                                    shift={editShift}
                                    onError={handleFormError}
                                    onSuccess={handleFormSuccess}
                                    onBack={handleBackToList}
                                    optionsData={optionsData}
                                />}
                        </div>
                    </Drawer>
                )}
            </Box>
        </Box>
    </>
    );
}
export default Activityboard;