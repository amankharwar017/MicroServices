
import { useMemo, useState } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Chip, Stack, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import type { MRT_ColumnDef, MRT_PaginationState, MRT_Row } from "material-react-table";
import Table from "../../components/Table";
import ShiftHistory from "./shift-history";
import type { ShiftResponse } from "../../types/shift";
import { exportShiftsToExcel } from "../shift-excel";
import { BooleanChip, DateTimeCell, ShiftCodeButton, StatusChip, createShiftColumns, SHIFT_MASTER_COLUMN_KEYS } from "../shift-utils";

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

    const columns: MRT_ColumnDef<ShiftResponse>[] = useMemo(() =>
        createShiftColumns<ShiftResponse>(SHIFT_MASTER_COLUMN_KEYS, (field) => {
            if (field.accessorKey === "shiftCode") {
                return {
                    Cell: ({ row }: { row: MRT_Row<ShiftResponse> }) => (
                        <ShiftCodeButton
                            code={row.original.shiftCode}
                            bold
                            onClick={() => {
                                setHistoryShiftId(row.original.id);
                                setHistoryShiftCode(row.original.shiftCode ?? "");
                            }}
                        />)
                };
            }

            if (field.accessorKey === "nightShift") {
                return {
                    Cell: ({ row }: { row: MRT_Row<ShiftResponse> }) => (
                        <BooleanChip
                            value={Boolean(row.original.nightShift)}
                            color="warning"
                        /> )
                };
            }

            if (field.accessorKey === "overtimeAllowed") {
                return {
                    Cell: ({ row }: { row: MRT_Row<ShiftResponse> }) => (
                        <BooleanChip
                            value={Boolean(row.original.overtimeAllowed)}
                            color="success"
                        /> )
                };
            }

            if (field.accessorKey === "status") {
                return {
                    Cell: ({ row }: { row: MRT_Row<ShiftResponse> }) => (
                        <StatusChip active={Boolean(row.original.status)} />
                    )
                };
            }

            if (field.accessorKey === "createdAt") {
                return {
                    header: "Created At",
                    Cell: ({ row }: { row: MRT_Row<ShiftResponse> }) => (
                        <DateTimeCell
                            value={row.original.createdAt}
                            emptyText="-"
                        /> )
                };
            }
            return {};
        }
     ), [] );

    const handleDownloadExcel = async () => {
        await exportShiftsToExcel(shifts);
    };

    const drilldownServerSide = useMemo(() => {
        if (!isServerPagination) {
            return undefined;
        }
        return {
            rowCount: totalCount,
            pagination: { pageIndex: page, pageSize },
            onPaginationChange: (
                updaterOrValue: | MRT_PaginationState | ((old: MRT_PaginationState) => MRT_PaginationState)) => {
                const newPagination =
                    typeof updaterOrValue === "function" ? updaterOrValue({ pageIndex: page, pageSize }) : updaterOrValue;
                onPageChange?.(newPagination.pageIndex, newPagination.pageSize);
            }
        };
    }, [isServerPagination, totalCount, page, pageSize, onPageChange]);

    return (
        <>
            <Dialog
                open={open}
                onClose={onClose}
                maxWidth="xl"
                fullWidth
                slotProps={{ paper: { sx: { borderRadius: 3, maxHeight: "90vh", display: "flex", flexDirection: "column" } } }}>
                <DialogTitle
                    sx={{
                        p: 2, display: "flex", alignItems: "center", justifyContent: "space-between",
                        borderBottom: "1px solid #e2e8f0", bgcolor: "#f8fafc"
                    }}
                >
                    <Box>
                        <Stack
                            direction="row"
                            spacing={1.5}
                            sx={{ alignItems: "center" }}
                        >
                            <Typography
                                variant="h6"
                                sx={{ fontWeight: 800, color: "#0f172a" }}>
                                {title}
                            </Typography>
                            <Chip
                                label={`${displayCount} ${displayCount === 1 ? "Record" : "Records"}`}
                                size="small"
                                color="primary"
                                sx={{ fontWeight: 700, borderRadius: 1.5 }}
                            />
                        </Stack>
                        {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
                    </Box>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <Button
                            variant="outlined"
                            size="small"
                            startIcon={<FileDownloadIcon />}
                            onClick={handleDownloadExcel}
                            disabled={!shifts.length}
                            sx={{ textTransform: "none", fontWeight: 600 }}>
                            Export
                        </Button>
                        <IconButton
                            onClick={onClose}
                            size="small">
                            <CloseIcon />
                        </IconButton>
                    </Stack>
                </DialogTitle>

                <DialogContent sx={{ p: 1.5, flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                    <Table
                        data={shifts}
                        columns={columns}
                        loading={loading}
                        emptyMessage="No shift records found for this selection."
                        maxHeight={520}
                        getRowId={(row) => String(row.id ?? row.shiftCode)}
                        serverSide={drilldownServerSide}
                    />
                </DialogContent>
                <DialogActions sx={{ px: 2, py: 1.5, borderTop: "1px solid #e2e8f0" }}>
                    <Button
                        variant="contained"
                        onClick={onClose}
                        sx={{ bgcolor: "#17324d", "&:hover": { bgcolor: "#0f2032" } }}>
                        Close
                    </Button>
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
