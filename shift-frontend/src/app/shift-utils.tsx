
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

export const normalizeExcelRow = (row: Record<string, unknown>): Record<string, unknown> => {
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