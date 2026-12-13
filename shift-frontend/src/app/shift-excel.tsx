import type { ChangeEvent, Dispatch, SetStateAction } from "react";
import type { MRT_ColumnDef } from "material-react-table";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import ExcelJS from "exceljs";
import * as XLSX from "xlsx";
import Table from "../components/Table";
import { downloadShiftTemplate, saveMultipleShifts, validateMultipleShifts, validateShiftExcelFile } from "./shift-api";
import { formatExcelDateTime, getApiErrorMessage, normalizeApplicableDays, normalizeExcelRow, toShiftPayload } from "./shift-utils";
import { shiftValidationSchema } from "./shift-validation";
import { historyFields } from "./activity/shift-history";
import type { ShiftResponse } from "../types/shift";
import { shiftResponseHeaders } from "../types/shift";

export type ShowTimedAlertFn = (title: string, text: string, icon: "success" | "error") => Promise<unknown>;

export type ExcelInvalidRow = {
    rowNumber: number;
    data: Record<string, unknown>;
    errors: string[];
};

export type SummaryCountsUpdate = {
    version: number;
    totalDelta: number;
    activeDelta: number;
    inactiveDelta: number;
    nightDelta: number;
};

export const excelPreviewColumns: MRT_ColumnDef<Record<string, unknown>>[] = historyFields
    .filter(({ accessorKey }) => !["createdBy", "createdAt", "updatedBy"].includes(accessorKey))
    .map(({ header, accessorKey }) => ({
        accessorKey,
        header,
        size: 160,
        minSize: 130,
        enableSorting: false,
        Cell: ({ cell }) => {
            const value = cell.getValue();
            return typeof value === "boolean"
                ? accessorKey === "status"
                    ? value ? "Active" : "Inactive"
                    : ["overtimeAllowed", "nightShift", "weeklyOff"].includes(accessorKey)
                        ? value ? "Yes" : "No"
                        : String(value)
                : accessorKey === "applicableDays" && Array.isArray(value)
                    ? value.join(", ")
                    : value == null ? "" : String(value);
        }
    }));

const MANDATORY_HEADERS = new Set(["shiftCode", "shiftName", "shiftType", "startTime", "endTime"]);

const formatShiftWorkbook = (workbook: ExcelJS.Workbook) => {
    const worksheet = workbook.worksheets[0];
    if (!worksheet) return workbook;
    const mandatoryRow = worksheet.getRow(1);
    const headerRow = worksheet.getRow(2);
    const columnCount = Math.max(headerRow.cellCount, mandatoryRow.cellCount);
    mandatoryRow.height = 24;
    headerRow.height = 28;
    for (let col = 1; col <= columnCount; col++) {
        const headerText = String(headerRow.getCell(col).value ?? "").trim();
        const isMandatory = headerText.endsWith("*");
        const mCell = mandatoryRow.getCell(col);
        mCell.value = isMandatory ? "Mandatory" : "Optional";
        mCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFE5E5" } };
        mCell.font = { bold: true, color: { argb: isMandatory ? "FFFF0000" : "FF008000" }, size: 10 };
        mCell.alignment = { horizontal: "center", vertical: "middle" };
        const hCell = headerRow.getCell(col);
        hCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
        hCell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
        hCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        hCell.border = { bottom: { style: "thin", color: { argb: "FF808080" } } };
        worksheet.getColumn(col).width = Math.max(headerText.length + 4, 20);
    }
    worksheet.views = [{ state: "frozen", ySplit: 2 }];
    return workbook;
};

const triggerWorkbookDownload = async (workbook: ExcelJS.Workbook, filename: string) => {
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};

export const exportShiftsToExcel = async (
    shifts: ShiftResponse[],
    onCloseMenu?: () => void,
    showTimedAlert?: ShowTimedAlertFn
) => {
    try {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Shift Master");
        const headers = shiftResponseHeaders.filter((header) => !["id", "isDeleted", "createdAt", "createdBy", "updatedBy", "updatedAt"].includes(header) && shifts.some((shift) => header in shift));
        const displayHeaders = headers.map((h) => `${h.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}${MANDATORY_HEADERS.has(h) ? "*" : ""}`);
        worksheet.addRow(displayHeaders.map((h) => (h.endsWith("*") ? "Mandatory" : "Optional")));
        worksheet.addRow(displayHeaders);
        shifts.forEach((shift) => worksheet.addRow(headers.map((header) => {
            const value = shift[header as keyof ShiftResponse];
            return header === "createdAt" || header === "updatedAt" ? formatExcelDateTime(value as string)
                : header === "status" ? (value ? "Active" : "Inactive")
                : ["overtimeAllowed", "nightShift", "weeklyOff"].includes(header) ? (value ? "Yes" : "No")
                : Array.isArray(value) ? value.join(", ") : value ?? "";
        })));
        formatShiftWorkbook(workbook);
        await triggerWorkbookDownload(workbook, "Shift_Master_Export.xlsx");
        onCloseMenu?.();
    } catch (error) {
        console.error("Failed to export shift data:", error);
        onCloseMenu?.();
        if (showTimedAlert) await showTimedAlert("Error!", "Failed to export shift data.", "error");
    }
};

export const downloadShiftExcelTemplate = async (
    onCloseMenu: () => void,
    showTimedAlert: ShowTimedAlertFn
) => {
    try {
        const response = await downloadShiftTemplate();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(response.data);
        formatShiftWorkbook(workbook);
        await triggerWorkbookDownload(workbook, "Shift_Master_Template.xlsx");
        onCloseMenu();
        await showTimedAlert("Success!", "Excel template downloaded successfully.", "success");
    } catch (error) {
        console.error("Failed to download Excel template:", error);
        onCloseMenu();
        await showTimedAlert("Error!", "Failed to download Excel template.", "error");
    }
};

export const processSelectedExcelFile = async (
    event: ChangeEvent<HTMLInputElement>,
    setExcelValidRows: Dispatch<SetStateAction<Record<string, unknown>[]>>,
    setExcelInvalidRows: Dispatch<SetStateAction<ExcelInvalidRow[]>>,
    setExcelDialogOpen: Dispatch<SetStateAction<boolean>>,
    showTimedAlert: ShowTimedAlertFn
) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
        void showTimedAlert("Invalid File!", "Please select an Excel file with the .xlsx extension.", "error");
        return;
    }
    if (file.size > 20 * 1024 * 1024) {
        void showTimedAlert("File Too Large!", "Please select an Excel file smaller than 20 MB.", "error");
        return;
    }
    try {
        const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
            void showTimedAlert("Invalid File!", "The selected Excel file does not contain a worksheet.", "error");
            return;
        }
        const worksheet = workbook.Sheets[sheetName];
        const allRows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: "", blankrows: false });
        if (allRows.length === 0) {
            void showTimedAlert("Empty File!", "The selected Excel file does not contain any records.", "error");
            return;
        }
        const hasMandatoryRow = (allRows[0] ?? []).some((cell) => String(cell ?? "").trim().toUpperCase() === "MANDATORY");
        const headerRowIndex = hasMandatoryRow ? 1 : 0;
        const dataStartRow = headerRowIndex + 2;
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { range: headerRowIndex, defval: "", blankrows: false })
            .filter((row) => Object.values(row).some((value) => String(value ?? "").trim() !== ""));
        if (rows.length === 0) {
            void showTimedAlert("Empty File!", "No shift records were found below the Excel headers. Fill in at least one row and upload again.", "error");
            return;
        }
        const fileValidation = (await validateShiftExcelFile(file)).data;
        if (!fileValidation.valid) {
            throw new Error(fileValidation.errors.join("; ") || "Excel file validation failed.");
        }
        const allowedDays = new Set(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"]);
        const codeCounts = new Map<string, number>();
        const nameCounts = new Map<string, number>();
        const normalizedRows = rows.map((row) => normalizeExcelRow(row));
        normalizedRows.forEach((row) => {
            const code = String(row.shiftCode ?? "").trim().toLowerCase();
            const name = String(row.shiftName ?? "").trim().toLowerCase();
            if (code) codeCounts.set(code, (codeCounts.get(code) ?? 0) + 1);
            if (name) nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
        });
        const preparedRows: { rowNumber: number; data: Record<string, unknown>; errors: string[]; validatedData: Record<string, unknown> }[] = [];
        for (let index = 0; index < normalizedRows.length; index++) {
            const row = normalizedRows[index];
            const errors: string[] = [];
            const suppliedDays = Array.isArray(row.applicableDays) ? row.applicableDays : String(row.applicableDays ?? "").split(/[,;]+/).map((day) => day.trim()).filter(Boolean);
            const invalidDays = suppliedDays.map((day) => String(day).trim().toUpperCase().replace(/\s+/g, "")).filter((day) => day && !allowedDays.has(day));
            if (invalidDays.length > 0) {
                errors.push(`applicableDays: Invalid weekday name(s): ${[...new Set(invalidDays)].join(", ")}`);
            }
            let validatedShift: Record<string, unknown> = row;
            try {
                validatedShift = await shiftValidationSchema.validate(row, { abortEarly: false }) as Record<string, unknown>;
            } catch (error: unknown) {
                if (error && typeof error === "object" && "inner" in error) {
                    const validationError = error as { inner?: { path?: string; message: string }[]; message?: string };
                    if (validationError.inner?.length) {
                        errors.push(...validationError.inner.map((item) => `${item.path || "Validation"}: ${item.message}`));
                    } else {
                        errors.push(validationError.message ?? "Validation failed.");
                    }
                } else {
                    errors.push(error instanceof Error ? error.message : "Failed to validate this record.");
                }
            }
            const code = String(row.shiftCode ?? "").trim().toLowerCase();
            const name = String(row.shiftName ?? "").trim().toLowerCase();
            if (code && (codeCounts.get(code) ?? 0) > 1) {
                errors.push("shiftCode: Shift code already exists in the uploaded Excel file.");
            }
            if (name && (nameCounts.get(name) ?? 0) > 1) {
                errors.push("shiftName: Shift name already exists in the uploaded Excel file.");
            }
            preparedRows.push({
                rowNumber: index + dataStartRow,
                data: row,
                errors: [...new Set(errors)],
                validatedData: {
                    ...validatedShift,
                    shiftCode: String(validatedShift.shiftCode ?? "").trim(),
                    shiftName: String(validatedShift.shiftName ?? "").trim(),
                    displayName: validatedShift.displayName || null,
                    breakStart: validatedShift.breakStart || null,
                    breakEnd: validatedShift.breakEnd || null,
                    shiftColor: validatedShift.shiftColor || null,
                    applicableDays: normalizeApplicableDays(validatedShift.applicableDays),
                    description: validatedShift.description || null,
                    attachment: validatedShift.attachment || null,
                    remarks: validatedShift.remarks || null
                }
            });
        }
        const response = await validateMultipleShifts(preparedRows.map((item) => item.data), dataStartRow);
        const backendResults = Array.isArray(response.data) ? response.data as { rowNumber: number; errors: string[] }[] : [];
        const backendErrorsByRow = new Map<number, string[]>();
        for (const result of backendResults) {
            backendErrorsByRow.set(result.rowNumber, result.errors ?? []);
        }
        const validRows: Record<string, unknown>[] = [];
        const invalidRows: ExcelInvalidRow[] = [];
        preparedRows.forEach((item, index) => {
            const backendErrors = backendErrorsByRow.get(item.rowNumber) ?? [];
            const allErrors = [...new Set([...item.errors, ...backendErrors])];
            if (allErrors.length > 0) {
                invalidRows.push({ rowNumber: item.rowNumber, data: item.data, errors: allErrors });
            } else {
                validRows.push(item.validatedData);
            }
        });
        setExcelValidRows(validRows);
        setExcelInvalidRows(invalidRows);
        setExcelDialogOpen(true);
    } catch (error) {
        console.error("Failed to read or validate Excel file:", error);
        const message = error instanceof Error && !("response" in error)
            ? error.message
            : getApiErrorMessage(error, "Failed to read or validate the Excel file.");
        void showTimedAlert("Validation Failed!", message, "error");
    }
};

export const saveValidExcelRows = async (
    excelValidRows: Record<string, unknown>[],
    setSummaryCountsUpdate: Dispatch<SetStateAction<SummaryCountsUpdate>>,
    setExcelDialogOpen: Dispatch<SetStateAction<boolean>>,
    setExcelValidRows: Dispatch<SetStateAction<Record<string, unknown>[]>>,
    setExcelInvalidRows: Dispatch<SetStateAction<ExcelInvalidRow[]>>,
    fetchShifts: () => Promise<void>,
    showTimedAlert: ShowTimedAlertFn
) => {
    if (excelValidRows.length === 0) { void showTimedAlert("No Valid Records!", "There are no valid records available to save.", "error"); return; }
    try {
        const payload: Record<string, unknown>[] = excelValidRows.map((shift) => toShiftPayload(shift));
        const response = await saveMultipleShifts(payload);
        const savedCount = payload.length;
        const activeDelta = payload.filter((shift) => shift.status === true).length;
        const inactiveDelta = payload.filter((shift) => shift.status === false).length;
        const nightDelta = payload.filter((shift) => shift.nightShift === true).length;
        setSummaryCountsUpdate((previous) => ({
            ...previous,
            version: previous.version + 1,
            totalDelta: savedCount,
            activeDelta,
            inactiveDelta,
            nightDelta
        }));
        window.dispatchEvent(new Event("shift-notification-update"));
        setExcelDialogOpen(false);
        setExcelValidRows([]);
        setExcelInvalidRows([]);
        await fetchShifts();
        await showTimedAlert("Success!", response.data?.message ?? "Valid shifts saved successfully.", "success");
    } catch (error) {
        console.error("Failed to save Excel records:", error);
        await showTimedAlert("Error!", getApiErrorMessage(error, "Failed to save valid Excel records."), "error");
    }
};


export const buildInvalidExcelPreviewRows = (excelInvalidRows: ExcelInvalidRow[]) =>
    excelInvalidRows.map((item) => ({
        rowNumber: item.rowNumber,
        ...item.data,
        reason: item.errors,
        invalidFields: item.errors.map((error) => {
            const lowerError = error.toLowerCase();
            if (lowerError.startsWith("duplicate shift code")) return "shiftCode";
            if (lowerError.startsWith("duplicate shift name")) return "shiftName";
            return error.split(":")[0].trim().split(".")[0].split("[")[0].trim();
        }),
    }));

export const getInvalidExcelPreviewColumns = (): MRT_ColumnDef<Record<string, unknown>>[] => [
    {
        accessorKey: "reason",
        header: "Reason",
        size: 380,
        minSize: 320,
        enableSorting: false,
        Cell: ({ cell }) => {
            const reasons = cell.getValue<string[]>();
            return (
                <Box sx={{ whiteSpace: "normal", minWidth: 280, py: 0.5 }}>
                    {(Array.isArray(reasons) ? reasons : [String(reasons ?? "")]).map((reason, index) => (
                        <Typography key={`${index}-${reason}`} component="div" variant="body2" sx={{ lineHeight: 1.5 }}>
                            {index + 1}. {reason}
                        </Typography>
                    ))}
                </Box>
            );
        },
    },
    ...excelPreviewColumns.map((column) => ({
        ...column,
        enableSorting: false,
        Cell: ({ row, cell }: { row: { original: Record<string, unknown> }; cell: { getValue: () => unknown } }) => {
            const invalidFields = Array.isArray(row.original.invalidFields) ? row.original.invalidFields as string[] : [];
            const isInvalid = invalidFields.some((field) => field.toLowerCase() === String(column.accessorKey).toLowerCase());
            const cellValue = cell.getValue();
            const value = typeof cellValue === "boolean"
                ? column.accessorKey === "status"
                    ? cellValue ? "Active" : "Inactive"
                    : ["overtimeAllowed", "nightShift", "weeklyOff"].includes(String(column.accessorKey)) ? (cellValue ? "Yes" : "No") : String(cellValue)
                : column.accessorKey === "applicableDays" && Array.isArray(cellValue) ? cellValue.join(", ") : cellValue;
            return (
                <Box component="span" sx={{ display: "inline-block", backgroundColor: isInvalid ? "#fff0b3" : "transparent", color: "inherit", padding: isInvalid ? "2px 8px" : 0, borderRadius: "4px" }}>
                    {String(value ?? "")}
                </Box>
            );
        },
    })),
];

export function ShiftExcelPreviewDialog({
    open, onClose, validRows, invalidRows, onSave,
}: {
    open: boolean;
    onClose: () => void;
    validRows: Record<string, unknown>[];
    invalidRows: ExcelInvalidRow[];
    onSave: () => void;
}) {
    const invalidPreviewRows = buildInvalidExcelPreviewRows(invalidRows);
    const invalidPreviewColumns = getInvalidExcelPreviewColumns();
    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="xl" sx={{ "& .MuiDialog-paper": { borderRadius: 2, overflow: "hidden", maxHeight: "90vh", display: "flex" } }}>
            <DialogTitle sx={{ backgroundColor: "#111827", color: "#ffffff", fontWeight: 700, py: 2 }}>Excel Import Preview</DialogTitle>
            <DialogContent sx={{ p: 2.5, backgroundColor: "#ffffff", overflowY: "auto", flex: "1 1 auto", minHeight: 0 }}>
                <Typography variant="h6" sx={{ mb: 0, fontWeight: 700 }}>Valid Records ({validRows.length})</Typography>
                <Table<Record<string, unknown>>
                    data={validRows}
                    columns={excelPreviewColumns}
                    getRowId={(row) => String(row.shiftCode ?? "")}
                    emptyMessage="No valid records found"
                />
                <Typography variant="h6" sx={{ mt: 1, mb: 0, fontWeight: 700 }}>Invalid Records ({invalidRows.length})</Typography>
                <Table<Record<string, unknown>>
                    data={invalidPreviewRows}
                    columns={invalidPreviewColumns}
                    getRowId={(row) => String(row.rowNumber ?? "")}
                    emptyMessage="No incorrect records found"
                />
            </DialogContent>
            <DialogActions sx={{ px: 2.5, py: 2, borderTop: "1px solid #e2e8f0", backgroundColor: "#ffffff", flexShrink: 0 }}>
                <Button variant="text" color="inherit" onClick={onClose}>Cancel</Button>
                <Button variant="contained" disabled={validRows.length === 0} onClick={onSave}>Save {validRows.length} Valid Records</Button>
            </DialogActions>
        </Dialog>
    );
}
