
import type { ShiftResponse, ShiftFormData } from "../types/shift";
import { Box, Chip, Typography } from "@mui/material";
import dayjs from "dayjs";

export const formatDateTimeParts = (value: unknown): { date: string; time: string } | null => {
    if (!value) return null;
    const raw = String(value);
    const [datePart, timePart] = raw.split("T");
    if (datePart && /^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
        const [year, month, day] = datePart.split("-");
        return { date: `${day}-${month}-${year}`, time: timePart?.split(".")[0] ?? "" };
    }
    const parsed = dayjs(raw);
    if (!parsed.isValid()) return { date: raw, time: "" };
    return { date: parsed.format("DD-MM-YYYY"), time: parsed.format("HH:mm:ss") };
};

export const DateTimeCell = ({ value, emptyText = "N/a", fontSize = "0.78rem" }: { value: unknown; emptyText?: string; fontSize?: string }) => {
    const parts = formatDateTimeParts(value);
    if (!parts) return <>{emptyText}</>;
    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
            <Typography component="span" sx={{ fontSize }}>{parts.date}</Typography>
            {parts.time && <Typography component="span" sx={{ fontSize }}>{parts.time}</Typography>}
        </Box>
    );
};

export const StatusChip = ({ active }: { active: boolean }) => (
    <Chip label={active ? "Active" : "Inactive"} size="small" sx={{ backgroundColor: active ? "#0b8e14" : "#ea0b0b", color: "#fff" }} />
);

export const BooleanChip = ({ value, color }: { value: boolean; color: "warning" | "success" }) => (
    <Chip label={value ? "Yes" : "No"} size="small" color={value ? color : "default"} variant={value ? "filled" : "outlined"} />
);

export const ShiftCodeButton = ({ code, onClick, bold = false }: { code?: string | null; onClick: () => void; bold?: boolean }) => (
    <Typography
        component="button"
        onClick={onClick}
        sx={{ border: 0, background: "transparent", padding: 0, color: "#1976d2", fontWeight: bold ? 700 : 600, cursor: "pointer", fontFamily: "inherit", fontSize: "inherit", textAlign: "left", "&:hover": { textDecoration: "underline" } }}
    >
        {code}
    </Typography>
);

export const formatExcelTime = (value: unknown): unknown => {
    if (typeof value === "number" && value >= 0 && value < 1) {
        const totalSeconds = Math.round(value * 86400) % 86400;
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }
    return value;
};

export const normalizeGraceValue = (value: unknown): unknown => {
    if (value === null || value === undefined || String(value).trim() === "") return null;
    if (typeof value === "number") return Number.isFinite(value) ? value : value;
    const normalizedValue = String(value).trim();
    return normalizedValue !== "" && Number.isFinite(Number(normalizedValue)) ? Number(normalizedValue) : value;
};

export const normalizeApplicableDays = (value: unknown): string[] => {
    const allowedDays = new Set(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"]);
    const days = Array.isArray(value) ? value : String(value ?? "").split(/[,;]+/);
    return days.map((day) => String(day).trim().toUpperCase()).filter(Boolean).map((day) => day.replace(/\s+/g, "")).filter((day) => allowedDays.has(day));
};

export const normalizeExcelRow = (rawRow: Record<string, unknown>): Record<string, unknown> => {
    const row = Object.fromEntries(Object.entries(rawRow).map(([key, value]) => [key.replace(/\*+$/, "").trim(), value]));
    const bool = (value: unknown, yes: string, no: string) => typeof value === "boolean" ? value : String(value ?? "").trim().toLowerCase() === yes.toLowerCase() ? true : String(value ?? "").trim().toLowerCase() === no.toLowerCase() ? false : value;
    return {
        ...row,
        shiftCode: row.shiftCode ?? row["Shift Code"],
        shiftName: row.shiftName ?? row["Shift Name"],
        displayName: row.displayName ?? row["Display Name"],
        shiftType: row.shiftType ?? row["Shift Type"],
        startTime: formatExcelTime(row.startTime ?? row["Start Time"]),
        endTime: formatExcelTime(row.endTime ?? row["End Time"]),
        breakStart: formatExcelTime(row.breakStart ?? row["Break Start"]),
        breakEnd: formatExcelTime(row.breakEnd ?? row["Break End"]),
        graceIn: normalizeGraceValue(row.graceIn ?? row["Grace In"]),
        graceOut: normalizeGraceValue(row.graceOut ?? row["Grace Out"]),
        overtimeAllowed: bool(row.overtimeAllowed ?? row["Overtime Allowed"], "yes", "no"),
        nightShift: bool(row.nightShift ?? row["Night Shift"], "yes", "no"),
        weeklyOff: bool(row.weeklyOff ?? row["Weekly Off"], "yes", "no"),
        shiftColor: row.shiftColor ?? row["Shift Color"],
        applicableDays: normalizeApplicableDays(row.applicableDays ?? row["Applicable Days"]),
        description: row.description ?? row["Description"],
        attachment: row.attachment ?? row["Attachment"],
        remarks: row.remarks ?? row["Remarks"],
        status: bool(row.status ?? row["Status"], "active", "inactive")
    };
};

export const formatExcelDateTime = (value?: string | null) => {
    if (!value) return "";
    const [date, time] = String(value).split("T");
    const [year, month, day] = date.split("-");
    return `${day}-${month}-${year}${time ? ` ${time.split(".")[0]}` : ""}`;
};

export const renderShiftValue = (shift: ShiftResponse, key: keyof ShiftResponse) => {
    const value = shift[key];
    if (key === "nightShift") return <BooleanChip value={Boolean(shift.nightShift)} color="warning" />;
    if (key === "overtimeAllowed") return <BooleanChip value={Boolean(shift.overtimeAllowed)} color="success" />;
    if (key === "status") return <StatusChip active={Boolean(shift.status)} />;
    if (key === "createdAt" || key === "updatedAt") return <DateTimeCell value={value} emptyText="N/a" />;
    if (value === null || value === undefined || value === "") return "N/a";
    if (value instanceof Set || Array.isArray(value)) return [...value].join(", ");
    if (typeof value === "boolean") return value ? "Yes" : "No";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
};

export const initialFormData: ShiftFormData = {
  shiftCode: "",
  shiftName: "",
  displayName: "",
  shiftType: "-",
  startTime: "",
  endTime: "",
  breakStart: "",
  breakEnd: "",
  graceIn: null,
  graceOut: null,
  overtimeAllowed: false,
  nightShift: false,
  weeklyOff: false,
  shiftColor: "#000000",
  applicableDays: [],
  description: "",
  attachment: "",
  remarks: "",
  status: true,
};

import Swal from "sweetalert2";
import type { MRT_ColumnDef } from "material-react-table";
import type { DropdownOptionResponse, ShiftDropdownOptionsResponse } from "../types/shift";

export const showTimedAlert = (title: string, text: string, icon: "success" | "error") =>
    Swal.fire({
        title, text, icon, timer: 2000, timerProgressBar: true, showConfirmButton: false, heightAuto: false,
        didOpen: (popup) => { if (popup.parentElement) popup.parentElement.style.zIndex = "20000"; },
    });

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
    const axiosError = error as { response?: { data?: { message?: string } } };
    return axiosError?.response?.data?.message ?? fallback;
};

export const toShiftPayload = (shift: Partial<ShiftFormData> & Record<string, unknown>) => ({
    ...shift,
    displayName: shift.displayName || null,
    breakStart: shift.breakStart || null,
    breakEnd: shift.breakEnd || null,
    shiftColor: shift.shiftColor || null,
    applicableDays: Array.isArray(shift.applicableDays)
        ? shift.applicableDays.map((day) => String(day ?? "").toUpperCase())
        : [],
    description: shift.description || null,
    attachment: shift.attachment || null,
    remarks: shift.remarks || null,
});

const mapDropdownOptions = (options: DropdownOptionResponse[] = []) =>
    options.map((option) => ({ label: option.name === "ALL" ? "All" : option.name, value: option.name }));

const toBoolOptions = (options: DropdownOptionResponse[] | undefined, trueValue: string) =>
    mapDropdownOptions(options).map((option) => ({ ...option, value: option.value.toLowerCase() === trueValue ? "true" : "false" }));

export const buildShiftOptionsData = (dropdownOptions?: ShiftDropdownOptionsResponse | null) => ({
    shiftTypeOptions: mapDropdownOptions(dropdownOptions?.shiftTypes),
    dayOptions: mapDropdownOptions(dropdownOptions?.applicableDays),
    overtimeOptions: toBoolOptions(dropdownOptions?.overtimeOptions, "yes"),
    nightShiftOptions: toBoolOptions(dropdownOptions?.nightShiftOptions, "yes"),
    weeklyOffOptions: toBoolOptions(dropdownOptions?.weeklyOffOptions, "yes"),
    statusOptions: toBoolOptions(dropdownOptions?.statusOptions, "active"),
});

export const shiftMasterColumns: MRT_ColumnDef<ShiftResponse>[] = [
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
    { accessorKey: "updatedAt", header: "Updated On", size: 150, enableSorting: false },
];

import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, IconButton, Menu, MenuItem, Tooltip } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import FilterListIcon from "@mui/icons-material/FilterList";
import type { ActiveFilterChip } from "./filterUtils";

export type SummaryCounts = { total: number; active: number; inactive: number; night: number };
export type SummaryFilter = "all" | "active" | "inactive" | "night";

export function ShiftActiveFiltersBar({
    chips, totalRows, onRemove,
}: {
    chips: ActiveFilterChip[];
    totalRows: number;
    onRemove: (key: string, itemValue?: string) => void;
}) {
    return (
        <Box className="shift-active-filters-bar">
            <FilterListIcon sx={{ color: "#64748b", fontSize: 19 }} />
            <Typography sx={{ fontSize: "0.82rem", fontWeight: 700, color: "#334155" }}>Active Filters:</Typography>
            {chips.length === 0 ? (
                <Typography sx={{ fontSize: "0.8rem", color: "#64748b", fontStyle: "italic" }}>All records showing (No filters active)</Typography>
            ) : chips.map((filter, index) => (
                <Chip
                    key={`${filter.key}-${filter.value}-${index}`} size="small" variant="outlined" label={`${filter.label}: ${filter.value}`}
                    {...(filter.key === "createdDateFrom" || filter.key === "createdDateTo" ? {} : { onDelete: () => onRemove(filter.key, filter.itemValue) })}
                    sx={{ height: 25, fontSize: "0.73rem", backgroundColor: "#f8fafc", borderColor: "#cbd5e1", color: "#475569" }}
                />
            ))}
            <Typography sx={{ fontSize: "0.75rem", color: "#475569", whiteSpace: "nowrap", ml: "auto" }}>{totalRows} records found</Typography>
        </Box>
    );
}

export function ShiftDeleteDialog({
    shift, onCancel, onConfirm,
}: {
    shift: ShiftResponse | null;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    return (
        <Dialog open={Boolean(shift)} onClose={onCancel} maxWidth="xs" fullWidth>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogContent>
                <DialogContentText>Are you sure you want to delete shift <strong>{shift?.shiftCode}</strong> ({shift?.shiftName})?</DialogContentText>
            </DialogContent>
            <DialogActions sx={{ p: 2, gap: 1 }}>
                <Button variant="outlined" onClick={onCancel}>Cancel</Button>
                <Button variant="contained" color="error" onClick={onConfirm} autoFocus>Yes, Delete</Button>
            </DialogActions>
        </Dialog>
    );
}

export function ShiftFabMenu({
    hovered, setHovered, menuAnchor, onOpenMenu, onCloseMenu, onExport, onDownloadTemplate, fileInputRef, onFileChange, onAdd,
}: {
    hovered: boolean;
    setHovered: (v: boolean) => void;
    menuAnchor: HTMLElement | null;
    onOpenMenu: (e: React.MouseEvent<HTMLElement>) => void;
    onCloseMenu: () => void;
    onExport: () => void;
    onDownloadTemplate: () => void;
    fileInputRef: React.RefObject<HTMLInputElement | null>;
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onAdd: () => void;
}) {
    return (
        <Box onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} className="shift-fab-wrap">
            <Tooltip title="Download Excel" placement="left">
                <IconButton aria-label="Download Excel" onClick={onOpenMenu} className={`fab-action shift-fab-action shift-fab-action--download ${hovered ? "shift-fab-action--visible" : ""}`}>
                    <FileDownloadOutlinedIcon />
                </IconButton>
            </Tooltip>
            <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={onCloseMenu} anchorOrigin={{ vertical: "top", horizontal: "left" }} transformOrigin={{ vertical: "bottom", horizontal: "right" }}>
                <MenuItem onClick={() => { onCloseMenu(); onExport(); }}>Export All Shift Data</MenuItem>
                <MenuItem onClick={onDownloadTemplate}>Download Excel Template</MenuItem>
            </Menu>
            <input ref={fileInputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={onFileChange} />
            <Tooltip title="Upload Excel" placement="left">
                <IconButton aria-label="Upload Excel" onClick={() => fileInputRef.current?.click()} className={`fab-action shift-fab-action shift-fab-action--upload ${hovered ? "shift-fab-action--visible" : ""}`}>
                    <FileUploadOutlinedIcon />
                </IconButton>
            </Tooltip>
            <Tooltip title="Add Shift" placement="left">
                <Button variant="contained" onClick={onAdd} className="dashboard-add-button shift-fab-add"><AddIcon /></Button>
            </Tooltip>
        </Box>
    );
}
