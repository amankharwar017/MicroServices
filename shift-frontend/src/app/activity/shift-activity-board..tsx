import { useState, useEffect, useRef } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import type { GridSortModel } from "@mui/x-data-grid";
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Drawer, IconButton, Tooltip, Typography, Menu, MenuItem, Paper } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { useDispatch, useSelector } from "react-redux";
import type { MRT_ColumnDef, MRT_PaginationState, MRT_SortingState } from "material-react-table";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import Table from "../../components/Table";
import ShiftForm from "./add-form.";
import EditForm from "./update-form";
import Dashboard from "./shift-dashboard";
import ShiftSearchForm from "./shift-search-filter";
import { searchShifts, deleteShift } from "../shift-api";
import { renderShiftValue } from "../shift-utils";
import type { ShiftResponse } from "../../types/shift";
import type { AppDispatch, RootState } from "../../redux/store";
import { setShifts } from "../../redux/shiftSlice";
import RefreshIcon from "@mui/icons-material/Refresh";
import Swal from "sweetalert2";
import ShiftHistory from "./shift-history";
import { invalidateShiftById } from "../../redux/cacheSlice";
import { downloadShiftExcelTemplate, excelPreviewColumns, exportShiftsToExcel, processSelectedExcelFile, saveValidExcelRows } from "../shift-excel";
import type { ExcelInvalidRow } from "../shift-excel";
import { fetchShiftDropdownOptions, selectFreshDropdownOptions,} from "../../redux/cacheSlice";
import type { DropdownOptionResponse } from "../../types/shift";

const showTimedAlert = (title: string, text: string, icon: "success" | "error") => Swal.fire({ title, text, icon, timer: 2000, timerProgressBar: true, showConfirmButton: false, heightAuto: false, didOpen: (popup) => popup.parentElement!.style.zIndex = "20000" });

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
    const [reloadToBeginning, setReloadToBeginning] = useState(0);
    const [summaryCountsUpdate, setSummaryCountsUpdate] = useState({ version: 0, totalDelta: 0, activeDelta: 0, inactiveDelta: 0, nightDelta: 0 });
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
        options.map((option) => ({
            label: option.name === "ALL" ? "All" : option.name,
            value: option.name,
        }));

    const optionsData = {
        shiftTypeOptions: mapOptions(dropdownOptions?.shiftTypes),
        dayOptions: mapOptions(dropdownOptions?.applicableDays),

        overtimeOptions: mapOptions(dropdownOptions?.overtimeOptions).map(option => ({
            ...option,
            value: option.value.toLowerCase() === "yes" ? "true" : "false",
        })),

        nightShiftOptions: mapOptions(dropdownOptions?.nightShiftOptions).map(option => ({
            ...option,
            value: option.value.toLowerCase() === "yes" ? "true" : "false",
        })),

        weeklyOffOptions: mapOptions(dropdownOptions?.weeklyOffOptions).map(option => ({
            ...option,
            value: option.value.toLowerCase() === "yes" ? "true" : "false",
        })),

        statusOptions: mapOptions(dropdownOptions?.statusOptions).map(option => ({
            ...option,
            value: option.value.toLowerCase() === "active" ? "true" : "false",
        })),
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
                const updatedShifts = shifts.map((item) => item.id === selectedShiftId ? { ...item, status: false } : item).filter((item) => searchParams.status === true ? item.status === true : searchParams.status === false ? item.status === false : true);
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

    const handleReload = () => {
        setSearchParams({ status: true });
        setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
        setReloadToBeginning((previous) => previous + 1);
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
    const pagination: MRT_PaginationState = { pageIndex: paginationModel.page, pageSize: paginationModel.pageSize };
    const sorting: MRT_SortingState = sortModel.map((item) => ({ id: item.field, desc: item.sort === "desc" }));
    return (<>
        <Box className="dashboard-layout">
            <Sidebar activePage={activePage} onPageChange={handlePageChange} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <Box component="main" className="dashboard-main" sx={{ ml: sidebarOpen ? "240px" : 0, width: sidebarOpen ? "calc(100% - 240px)" : "100%", transition: "all 0.3s ease" }}>
                <Header username={username} role={role} anchorEl={profileAnchorEl} onProfileClick={handleProfileClick} onProfileClose={handleProfileClose} onLogout={onLogout} onMenuClick={() => setSidebarOpen((previous) => !previous)} />
                <Box className="dashboard-content">
                    {activePage === "master" ? (
                        <>
                            <Paper elevation={0} sx={{ p: 2, mb: 2, border: "1px solid #e2e8f0", borderRadius: 3, backgroundColor: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <Box>
                                    <Typography variant="h5" sx={{ fontWeight: 800 }}>Shift Master</Typography>
                                    <Typography variant="body2" color="text.secondary">Manage shift details, operational status and records</Typography>
                                </Box>
                                <Tooltip title="Reload">
                                    <IconButton onClick={handleReload}>
                                        <RefreshIcon />
                                    </IconButton>
                                </Tooltip>
                            </Paper>
                            <ShiftSearchForm onSearch={handleSearch} totalRows={totalRows} refreshSummaryCounts={summaryCountsRefresh} summaryCountsUpdate={summaryCountsUpdate} reloadToBeginning={reloadToBeginning}  optionsData={optionsData}/>
                            <Box className="shift-table-card" sx={{ width: "100%", maxWidth: "100%", overflow: "hidden" }}>
                                <Box className="shift-table-card-content">
                                    <Table<ShiftResponse>
                                        data={shifts}
                                        columns={shiftColumns.map((column) => ({
                                            ...column,
                                            Cell: column.accessorKey === "shiftCode"
                                                ? ({ row }) => (
                                                    <Typography
                                                        component="button"
                                                        onClick={() => handleViewHistory(row.original.id)} sx={{ border: 0, background: "transparent", padding: 0, color: "#1976d2", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", fontSize: "inherit", textAlign: "left", "&:hover": { textDecoration: "underline" } }} >
                                                        {row.original.shiftCode}
                                                    </Typography>
                                                )
                                                : ({ row }) => renderShiftValue(row.original, column.accessorKey as keyof ShiftResponse)
                                        }))}
                                        getRowId={(row) => String(row.id)}
                                        recordCount={totalRows}
                                        countText={`Total: ${totalRows}`}
                                        emptyMessage="No shifts found"
                                        enableRowActions
                                        renderRowActions={(shift) => (
                                            <Box className="shift-table-actions" sx={{ display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 0.5 }}>
                                                {role === "ADMIN" && (
                                                    <>
                                                        {shift.status && !shift.isDeleted && (<Tooltip title="Delete">
                                                            <IconButton size="small" className="shift-delete-button" onClick={() => handleDelete(shift)}> <DeleteIcon fontSize="small" /> </IconButton>
                                                        </Tooltip>
                                                        )}
                                                        <Tooltip title="Edit">
                                                            <IconButton size="small" className="shift-edit-button" onClick={() => handleEdit(shift.id)}> <EditIcon fontSize="small" /> </IconButton>
                                                        </Tooltip>
                                                    </>
                                                )}
                                                <Tooltip title="View">
                                                    <IconButton size="small" className="shift-view-button" onClick={() => handleViewHistory(shift.id)}> <VisibilityIcon fontSize="small" /> </IconButton>
                                                </Tooltip>
                                            </Box>
                                        )}
                                        maxHeight="60vh"
                                        tableOptions={{
                                            manualPagination: true,
                                            manualSorting: true,
                                            rowCount: totalRows,
                                            displayColumnDefOptions: { "mrt-row-actions": { header: "Action", size: 150, minSize: 150 } },
                                            onPaginationChange: (updater) => {
                                                const nextPagination = typeof updater === "function" ? updater(pagination) : updater;
                                                setPaginationModel({ page: nextPagination.pageIndex, pageSize: nextPagination.pageSize });
                                            },
                                            onSortingChange: (updater) => {
                                                const nextSorting = typeof updater === "function" ? updater(sorting) : updater;
                                                setSortModel(nextSorting.map((item) => ({ field: item.id, sort: item.desc ? "desc" : "asc" })));
                                            },
                                            state: { pagination, sorting },
                                            muiTablePaperProps: { elevation: 0, className: "shift-table-grid-wrapper", sx: { backgroundColor: "#ffffff", boxShadow: "none", width: "100%", maxWidth: "100%", overflow: "hidden", "&:fullscreen": { width: "100%", height: "100%", maxWidth: "100%", backgroundColor: "#ffffff", display: "flex", flexDirection: "column" }, "&:fullscreen .MuiTableContainer-root": { flex: "1 1 auto", minHeight: 0, maxHeight: "none" } } },
                                            muiTableContainerProps: { sx: { maxHeight: "60vh", overflow: "auto", position: "relative", isolation: "isolate", scrollbarWidth: "auto", "&::-webkit-scrollbar": { width: "12px", height: "12px" }, "&::-webkit-scrollbar-track": { backgroundColor: "#e5e7eb" }, "&::-webkit-scrollbar-thumb": { backgroundColor: "#6b7280", borderRadius: "6px" }, "&::-webkit-scrollbar-thumb:hover": { backgroundColor: "#374151" }, "& thead th": { paddingTop: "6px", paddingBottom: "6px" } } },
                                            muiTableProps: { className: "shift-data-grid", stickyHeader: true, sx: { minWidth: 1400, borderCollapse: "separate", borderSpacing: 0 } },
                                            muiTableHeadCellProps: { sx: { fontSize: "0.78rem", fontWeight: 700, color: "#ffffff", backgroundColor: "#111111", borderBottom: "none", whiteSpace: "nowrap", "& .Mui-TableHeadCell-Content": { color: "#ffffff" }, "& .MuiTableSortLabel-root": { color: "#ffffff !important", opacity: 1 }, "& .MuiTableSortLabel-root:hover": { color: "#ffffff !important" }, "& .MuiTableSortLabel-icon": { color: "#ffffff !important", opacity: 1, visibility: "visible" }, "& .MuiTableSortLabel-root.Mui-active .MuiTableSortLabel-icon": { color: "#ffffff !important", opacity: 1, visibility: "visible" }, "& .MuiButtonBase-root": { color: "#ffffff" } } },
                                            muiTableBodyRowProps: { hover: true, sx: { "&:hover": { backgroundColor: "#f3f4f6" } } },
                                            muiTableBodyCellProps: { sx: { whiteSpace: "nowrap" } }
                                        }}
                                    />
                                </Box>
                            </Box>
                            {historyShiftId !== null && <ShiftHistory shiftId={historyShiftId} shiftCode={historyShiftCode} onClose={handleCloseHistory} />}
                            <Dialog open={excelDialogOpen} onClose={() => setExcelDialogOpen(false)} fullWidth maxWidth="xl" sx={{ "& .MuiDialog-paper": { borderRadius: 2, overflow: "hidden", maxHeight: "90vh", display: "flex" } }}>
                                <DialogTitle sx={{ backgroundColor: "#111827", color: "#ffffff", fontWeight: 700, py: 2 }}>Excel Import Preview</DialogTitle>
                                <DialogContent sx={{ p: 2.5, backgroundColor: "#ffffff", overflowY: "auto", flex: "1 1 auto", minHeight: 0 }}>
                                    <Typography variant="h6" sx={{ mb: 0, fontWeight: 700 }}>Valid Records ({excelValidRows.length})</Typography>
                                    <Table<Record<string, unknown>>
                                        data={excelValidRows}
                                        columns={excelPreviewColumns}
                                        getRowId={(row) => String(row.shiftCode ?? "")}
                                        emptyMessage="No valid records found"
                                        maxHeight="35vh"
                                        tableOptions={{ enableGlobalFilter: false, enableSorting: false, enableColumnActions: false, muiTablePaperProps: { elevation: 0, sx: { borderRadius: 0 } }, muiTableHeadCellProps: { sx: { backgroundColor: "#334155", color: "#ffffff", fontWeight: 700, whiteSpace: "nowrap" } }, muiTableContainerProps: { sx: { overflow: "auto", "&::-webkit-scrollbar": { width: 10, height: 10 }, "&::-webkit-scrollbar-thumb": { backgroundColor: "#94a3b8", borderRadius: 5 } } } }}
                                    />
                                    <Typography variant="h6" sx={{ mt: 1, mb: 0, fontWeight: 700 }}>Invalid Records ({excelInvalidRows.length})</Typography>
                                    <Table<Record<string, unknown>>
                                        data={excelInvalidRows.map((item) => ({
                                            rowNumber: item.rowNumber,
                                            ...item.data,
                                            reason: item.errors,
                                            invalidFields: item.errors.map((error) => {
                                                const lowerError = error.toLowerCase();
                                                if (lowerError.startsWith("duplicate shift code")) return "shiftCode";
                                                if (lowerError.startsWith("duplicate shift name")) return "shiftName";
                                                const field = error.split(":")[0].trim();
                                                return field.split(".")[0].split("[")[0].trim();
                                            })
                                        }))}
                                        columns={[
                                            {
                                                accessorKey: "reason", header: "Reason", size: 380, minSize: 320, enableSorting: false, Cell: ({ cell }) => {
                                                    const reasons = cell.getValue<string[]>();
                                                    return <Box sx={{ whiteSpace: "normal", minWidth: 280, py: 0.5 }}>{(Array.isArray(reasons) ? reasons : [String(reasons ?? "")]).map((reason, index) => <Typography key={`${index}-${reason}`} component="div" variant="body2" sx={{ lineHeight: 1.5 }}>{index + 1}. {reason}</Typography>)}</Box>;
                                                }
                                            }, ...excelPreviewColumns.map((column) => ({
                                                ...column,
                                                enableSorting: false,
                                                Cell: ({ row, cell }: { row: { original: Record<string, unknown> }; cell: { getValue: () => unknown } }) => {
                                                    const invalidFields = Array.isArray(row.original.invalidFields) ? row.original.invalidFields as string[] : [];
                                                    const isInvalid = invalidFields.some((field) => field.toLowerCase() === String(column.accessorKey).toLowerCase());
                                                    const cellValue = cell.getValue();
                                                    const value = typeof cellValue === "boolean" ? column.accessorKey === "status" ? cellValue ? "Active" : "Inactive" : ["overtimeAllowed", "nightShift", "weeklyOff"].includes(String(column.accessorKey)) ? cellValue ? "Yes" : "No" : String(cellValue) : column.accessorKey === "applicableDays" && Array.isArray(cellValue) ? cellValue.join(", ") : cellValue;
                                                    return <Box component="span" sx={{ display: "inline-block", backgroundColor: isInvalid ? "#fff0b3" : "transparent", color: "inherit", padding: isInvalid ? "2px 8px" : 0, borderRadius: "4px" }}>{String(value ?? "")}</Box>;
                                                }
                                            }))
                                        ]}
                                        getRowId={(row) => String(row.rowNumber ?? "")}
                                        emptyMessage="No incorrect records found"
                                        maxHeight="35vh"
                                        tableOptions={{ enableGlobalFilter: false, enableSorting: false, enableColumnActions: false, muiTablePaperProps: { elevation: 0, sx: { borderRadius: 0 } }, muiTableHeadCellProps: { sx: { backgroundColor: "#334155", color: "#ffffff", fontWeight: 700, whiteSpace: "nowrap" } }, muiTableContainerProps: { sx: { overflow: "auto", "&::-webkit-scrollbar": { width: 10, height: 10 }, "&::-webkit-scrollbar-thumb": { backgroundColor: "#94a3b8", borderRadius: 5 } } } }}
                                    />
                                </DialogContent>
                                <DialogActions sx={{ px: 2.5, py: 2, borderTop: "1px solid #e2e8f0", backgroundColor: "#ffffff", flexShrink: 0 }}>
                                    <Button variant="text" color="inherit" onClick={() => setExcelDialogOpen(false)}>Cancel</Button>
                                    <Button variant="contained" disabled={excelValidRows.length === 0} onClick={handleSaveExcelRows}>Save {excelValidRows.length} Valid Records</Button>
                                </DialogActions>
                            </Dialog>
                            <Dialog open={deleteDialogOpen} onClose={() => handleDelete(undefined, "cancel")} maxWidth="xs" fullWidth>
                                <DialogTitle>Confirm Delete</DialogTitle>
                                <DialogContent>
                                    <DialogContentText>Are you sure you want to delete shift <strong>{shiftToDelete?.shiftCode}</strong> ({shiftToDelete?.shiftName})?</DialogContentText>
                                </DialogContent>
                                <DialogActions sx={{ p: 2, gap: 1 }}>
                                    <Button variant="outlined" onClick={() => handleDelete(undefined, "cancel")}>Cancel</Button>
                                    <Button variant="contained" color="error" onClick={() => handleDelete(undefined, "confirm")} autoFocus>Yes, Delete</Button>
                                </DialogActions>
                            </Dialog>
                        </>
                    ) : (
                        <Dashboard />
                    )}
                </Box>
                {activePage === "master" && !showForm && (
                    <Box onMouseEnter={() => setFabHovered(true)} onMouseLeave={() => setFabHovered(false)} sx={{ position: "fixed", right: 24, bottom: 70, zIndex: 1400, width: 44, height: 180 }}>
                        <Tooltip title="Download Excel" placement="left">
                            <IconButton aria-label="Download Excel" onClick={handleDownloadMenuOpen} className="fab-action" sx={{ position: "absolute", right: 0, bottom: 120, width: 44, height: 44, minWidth: 44, p: 0, borderRadius: "50%", color: "#fff", backgroundColor: "#16a34a", boxShadow: "0 3px 8px rgba(0,0,0,0.25)", opacity: fabHovered ? 1 : 0, visibility: fabHovered ? "visible" : "hidden", pointerEvents: fabHovered ? "auto" : "none", transform: fabHovered ? "translateY(0)" : "translateY(8px)", transition: "opacity 180ms ease, transform 180ms ease, background-color 180ms ease", "&:hover": { backgroundColor: "#15803d" } }}>
                                <FileDownloadOutlinedIcon />
                            </IconButton>
                        </Tooltip>
                        <Menu anchorEl={downloadMenuAnchor} open={Boolean(downloadMenuAnchor)} onClose={handleDownloadMenuClose} anchorOrigin={{ vertical: "top", horizontal: "left" }} transformOrigin={{ vertical: "bottom", horizontal: "right" }}>
                            <MenuItem onClick={() => { handleDownloadMenuClose(); void handleDownloadExcel(); }}>Export All Shift Data</MenuItem>
                            <MenuItem onClick={handleDownloadTemplate}>Download Excel Template</MenuItem>
                        </Menu>
                        <input ref={excelFileInputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={handleSelectExcelFile} />
                        <Tooltip title="Upload Excel" placement="left">
                            <IconButton aria-label="Upload Excel" onClick={() => excelFileInputRef.current?.click()} className="fab-action" sx={{ position: "absolute", right: 0, bottom: 60, width: 44, height: 44, minWidth: 44, p: 0, borderRadius: "50%", color: "#fff", backgroundColor: "#0284c7", boxShadow: "0 3px 8px rgba(0,0,0,0.25)", opacity: fabHovered ? 1 : 0, visibility: fabHovered ? "visible" : "hidden", pointerEvents: fabHovered ? "auto" : "none", transform: fabHovered ? "translateY(0)" : "translateY(8px)", transition: "opacity 180ms ease, transform 180ms ease, background-color 180ms ease", "&:hover": { backgroundColor: "#0369a1" } }}>
                                <FileUploadOutlinedIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Add Shift" placement="left">
                            <Button variant="contained" onClick={handleAddShift} className="dashboard-add-button" sx={{ position: "absolute", right: 0, bottom: 70, minWidth: 44, width: 44, height: 44, p: 0, borderRadius: "50%", backgroundColor: "#1976d2", color: "#fff", boxShadow: "0 3px 8px rgba(0,0,0,0.25)", "&:hover": { backgroundColor: "#1565c0" } }}>
                                <AddIcon />
                            </Button>
                        </Tooltip>
                    </Box>
                )}
                {activePage === "master" && (
                    <Drawer anchor="right" open={showForm} onClose={handleBackToList} className="shift-form-drawer">
                        <div className="shift-form-drawer-content">
                            {editShiftId === null ? <ShiftForm onError={handleFormError} onSuccess={handleFormSuccess} onBack={handleBackToList}  optionsData={optionsData}/> : <EditForm editShiftId={editShiftId} onError={handleFormError} onSuccess={handleFormSuccess} onBack={handleBackToList} optionsData={optionsData}/>}
                        </div>
                    </Drawer>
                )}
            </Box>
        </Box>
    </>
    );
}
export default Activityboard;