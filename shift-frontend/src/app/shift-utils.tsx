
import type { ShiftResponse,ShiftFormData } from "../types/shift";
import { Chip } from "@mui/material";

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
    if (key === "nightShift") return <Chip label={shift.nightShift ? "Yes" : "No"} size="small" color={shift.nightShift ? "warning" : "default"} variant={shift.nightShift ? "filled" : "outlined"} />;
    if (key === "overtimeAllowed") return <Chip label={shift.overtimeAllowed ? "Yes" : "No"} size="small" color={shift.overtimeAllowed ? "success" : "default"} variant={shift.overtimeAllowed ? "filled" : "outlined"} />;
    if (key === "status") return <Chip label={shift.status ? "Active" : "Inactive"} size="small" sx={shift.status ? { backgroundColor: "#0b8e14", color: "#fff" } : { backgroundColor: "#ea0b0b", color: "#fff" }} />;
    if (key === "createdAt" || key === "updatedAt") {
        if (!value) return "N/a";
        const [date, time] = String(value).split("T");
        const [year, month, day] = date.split("-");
        return <>{`${day}-${month}-${year}`}<br />{time?.split(".")[0]}</>;
    }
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