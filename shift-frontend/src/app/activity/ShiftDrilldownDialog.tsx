import { useMemo, useState } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Chip, Stack, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import type { MRT_ColumnDef, MRT_PaginationState, MRT_Row } from "material-react-table";
import Table from "../../components/Table";
import ShiftHistory from "./shift-history";
import type { ShiftResponse } from "../../types/shift";
import { exportShiftsToExcel } from "../shift-excel";
import { BooleanChip, DateTimeCell, ShiftCodeButton, StatusChip } from "../shift-utils";

export type ShiftDrilldownDialogProps = {
    open: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    shifts: ShiftResponse[];
    loading?: boolean;
    totalCount?: number;
    page?: number;
    pageSize?: number;
    onPageChange?: (page: number, pageSize: number) => void;
};

export default function ShiftDrilldownDialog({ open, onClose, title, subtitle, shifts, loading = false, totalCount, page = 0, pageSize = 10, onPageChange }: ShiftDrilldownDialogProps) {
    const [historyShiftId, setHistoryShiftId] = useState<number | null>(null);
    const [historyShiftCode, setHistoryShiftCode] = useState<string>("");

    const isServerPagination = typeof totalCount === "number" && typeof onPageChange === "function";
    const displayCount = isServerPagination ? totalCount : shifts.length;

    const columns: MRT_ColumnDef<ShiftResponse>[] = useMemo(() => [
        { accessorKey: "shiftCode", header: "Shift Code", size: 130, enableSorting: true,
            Cell: ({ row }: { row: MRT_Row<ShiftResponse> }) => (
                <ShiftCodeButton code={row.original.shiftCode} bold onClick={() => { setHistoryShiftId(row.original.id); setHistoryShiftCode(row.original.shiftCode ?? ""); }} />
            )
        },
        { accessorKey: "shiftName", header: "Shift Name", size: 170, enableSorting: true },
        { accessorKey: "shiftType", header: "Shift Type", size: 130, enableSorting: true },
        { accessorKey: "startTime", header: "Start Time", size: 110 },
        { accessorKey: "endTime", header: "End Time", size: 110 },
        { accessorKey: "workingHours", header: "Working Hours", size: 130 },
        { accessorKey: "nightShift", header: "Night Shift", size: 110, Cell: ({ row }) => <BooleanChip value={Boolean(row.original.nightShift)} color="warning" /> },
        { accessorKey: "overtimeAllowed", header: "Overtime", size: 110, Cell: ({ row }) => <BooleanChip value={Boolean(row.original.overtimeAllowed)} color="success" /> },
        { accessorKey: "status", header: "Status", size: 120, Cell: ({ row }) => <StatusChip active={Boolean(row.original.status)} /> },
        { accessorKey: "createdAt", header: "Created At", size: 160, enableSorting: true, Cell: ({ row }) => <DateTimeCell value={row.original.createdAt} emptyText="-" /> }
    ], []);

    const handleDownloadExcel = async () => {
        await exportShiftsToExcel(shifts);
    };

    const drilldownServerSide = useMemo(() => (isServerPagination ? {
        rowCount: totalCount,
        pagination: { pageIndex: page, pageSize },
        onPaginationChange: (updaterOrValue: MRT_PaginationState | ((old: MRT_PaginationState) => MRT_PaginationState)) => {
            const newPagination = typeof updaterOrValue === "function" ? updaterOrValue({ pageIndex: page, pageSize }) : updaterOrValue;
            onPageChange?.(newPagination.pageIndex, newPagination.pageSize);
        },
    } : undefined), [isServerPagination, totalCount, page, pageSize, onPageChange]);

    return (
        <>
            <Dialog open={open} onClose={onClose} maxWidth="xl" fullWidth slotProps={{ paper: { sx: { borderRadius: 3, maxHeight: "90vh", display: "flex", flexDirection: "column" } } }}>
                <DialogTitle sx={{ p: 2, display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #e2e8f0", bgcolor: "#f8fafc" }}>
                    <Box>
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                            <Typography variant="h6" sx={{ fontWeight: 800, color: "#0f172a" }}>{title}</Typography>
                            <Chip label={`${displayCount} ${displayCount === 1 ? "Record" : "Records"}`} size="small" color="primary" sx={{ fontWeight: 700, borderRadius: 1.5 }} />
                        </Stack>
                        {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
                    </Box>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <Button variant="outlined" size="small" startIcon={<FileDownloadIcon />} onClick={handleDownloadExcel} disabled={!shifts.length} sx={{ textTransform: "none", fontWeight: 600 }}>Export</Button>
                        <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
                    </Stack>
                </DialogTitle>

                <DialogContent sx={{ p: 1.5, flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                    <Table
                        data={shifts}
                        columns={columns}
                        loading={loading}
                        variant="drilldown"
                        emptyMessage="No shift records found for this selection."
                        maxHeight={520}
                        getRowId={(row) => String(row.id ?? row.shiftCode)}
                        serverSide={drilldownServerSide}
                    />
                </DialogContent>

                <DialogActions sx={{ px: 2, py: 1.5, borderTop: "1px solid #e2e8f0" }}>
                    <Button variant="contained" onClick={onClose} sx={{ bgcolor: "#17324d", "&:hover": { bgcolor: "#0f2032" } }}>Close</Button>
                </DialogActions>
            </Dialog>

            {historyShiftId !== null && (
                <ShiftHistory
                    shiftId={historyShiftId}
                    shiftCode={historyShiftCode}
                    onClose={() => { 
                        setHistoryShiftId(null);
                        setHistoryShiftCode(""); 
                    }}
                />
            )}
        </>
    );
}
