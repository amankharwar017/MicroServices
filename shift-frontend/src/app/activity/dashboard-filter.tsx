import { Box, Button, Chip, Paper, Typography } from "@mui/material";
import type { Dispatch, SetStateAction } from "react";
import TextField from "../../components/TextField";
import MultiselectAutoComplete from "../../components/MultiselectAutoComplete";
import dayjs from "dayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";

export type ShiftDashboardFilters = {
    search?: string;
    shiftTypes: string[];
    status: string[];
    nightShift: string[];
    createdDateFrom: string;
    createdDateTo: string;
};

type Option = { id?: number | string; name: string };

type DashboardFilterBarProps = {
    filters: ShiftDashboardFilters;
    appliedFilters: ShiftDashboardFilters;
    setFilters: Dispatch<SetStateAction<ShiftDashboardFilters>>;
    setAppliedFilters: Dispatch<SetStateAction<ShiftDashboardFilters>>;
    onApply: () => void;
    onReset: () => void;
    onRemoveChip?: (nextFilters: ShiftDashboardFilters) => void;
    optionsData: { shiftTypes?: Option[] } | null;
    recordCount: number;
};

export default function DashboardFilterBar({ filters, appliedFilters, setFilters, setAppliedFilters, onApply, onReset, onRemoveChip, optionsData, recordCount }: DashboardFilterBarProps) {
    const chips: { label: string; type: string; value?: string }[] = [];

    appliedFilters.shiftTypes.forEach(value => {
        chips.push({ label: `Shift Type: ${value}`, type: "shiftType", value });
    });

    appliedFilters.status.forEach(value => {
        chips.push({ label: `Status: ${value}`, type: "status", value });
    });

    appliedFilters.nightShift.forEach(value => {
        chips.push({ label: `Night Shift: ${value}`, type: "nightShift", value });
    });

    if (appliedFilters.createdDateFrom) {
        chips.push({ label: `From: ${dayjs(appliedFilters.createdDateFrom).format("DD-MM-YYYY")}`, type: "createdDateFrom", value: appliedFilters.createdDateFrom });
    }

    if (appliedFilters.createdDateTo) {
        chips.push({ label: `To: ${dayjs(appliedFilters.createdDateTo).format("DD-MM-YYYY")}`, type: "createdDateTo", value: appliedFilters.createdDateTo });
    }

    const today = dayjs().format("YYYY-MM-DD");

    //after cross button press in chip
    const removeFilter = (type: string, value?: string) => {
        let nextFilters: ShiftDashboardFilters = appliedFilters;

        if (type === "shiftType") {
            const shiftTypes = appliedFilters.shiftTypes.filter(item => item !== value);
            setFilters(prev => ({ ...prev, shiftTypes }));
            nextFilters = { ...appliedFilters, shiftTypes };
        } else if (type === "status") {
            const status = appliedFilters.status.filter(item => item !== value);
            setFilters(prev => ({ ...prev, status }));
            nextFilters = { ...appliedFilters, status };
        } else if (type === "nightShift") {
            const nightShift = appliedFilters.nightShift.filter(item => item !== value);
            setFilters(prev => ({ ...prev, nightShift }));
            nextFilters = { ...appliedFilters, nightShift };
        } else if (type === "createdDateFrom") {
            setFilters(prev => ({ ...prev, createdDateFrom: "" }));
            nextFilters = { ...appliedFilters, createdDateFrom: "" };
        } else if (type === "createdDateTo") {
            setFilters(prev => ({ ...prev, createdDateTo: "" }));
            nextFilters = { ...appliedFilters, createdDateTo: "" };
        }

        setAppliedFilters(nextFilters);
        onRemoveChip?.(nextFilters);
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Paper elevation={0} sx={{ p: 2, mb: 2.5, border: "1px solid #e2e8f0", borderRadius: 3 }}>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, mb: 2 }}>
                    <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Dashboard Filters</Typography>
                        <Typography variant="caption" color="text.secondary">Filter the dashboard and recalculate all cards and charts.</Typography>
                    </Box>
                </Box>

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))", lg: "repeat(5, minmax(0, 1fr))" }, gap: 2, "& .MuiInputLabel-root": { fontWeight: 700, color: "#17324d" } }}>
                    <DatePicker
                        label="Created From"
                        value={filters.createdDateFrom ? dayjs(filters.createdDateFrom) : null}
                        onChange={value => {
                            const date = value?.format("YYYY-MM-DD") ?? "";
                            if (date && date > today) return;
                            setFilters(prev => ({ ...prev, createdDateFrom: date }));
                        }}
                        maxDate={dayjs(today)}
                        format="DD-MM-YYYY"
                        slotProps={{
                            actionBar: { actions: ["today"] },
                            textField: { size: "small", fullWidth: true }
                        }}
                    />
                    <DatePicker
                        label="Created To"
                        value={filters.createdDateTo ? dayjs(filters.createdDateTo) : null}
                        onChange={value => {
                            const date = value?.format("YYYY-MM-DD") ?? "";
                            if (date && date > today) return;
                            if (date && filters.createdDateFrom && date < filters.createdDateFrom) return;

                            setFilters(prev => ({ ...prev, createdDateTo: date }));
                            setAppliedFilters(prev => ({ ...prev, createdDateTo: date }));
                        }}
                        minDate={filters.createdDateFrom ? dayjs(filters.createdDateFrom) : undefined}
                        maxDate={dayjs(today)}
                        format="DD-MM-YYYY"
                        slotProps={{
                            actionBar: { actions: ["today"] },
                            textField: { size: "small", fullWidth: true }
                        }}
                    />

                    <MultiselectAutoComplete
                        label="Shift Type"
                        name="shiftType"
                        value={filters.shiftTypes}
                        options={[{ label: "All", value: "All" }, ...(optionsData?.shiftTypes?.map(item => ({ label: item.name, value: item.name })) ?? [])]}
                        multiple
                        onChange={value => {
                            const selected = Array.isArray(value) ? value : [];
                            const allShiftTypes = optionsData?.shiftTypes?.map(item => item.name) ?? [];
                            setFilters(prev => ({
                                ...prev,
                                shiftTypes: selected.includes("All")
                                    ? selected.length === allShiftTypes.length + 1
                                        ? []
                                        : allShiftTypes
                                    : selected
                            }));
                        }}
                    />

                    <MultiselectAutoComplete
                        label="Status"
                        name="status"
                        value={filters.status[0] ?? ""}
                        options={[{ label: "Active", value: "Active" }, { label: "Inactive", value: "Inactive" }]}
                        multiple={false}
                        onChange={value => {
                            setFilters(prev => ({ ...prev, status: value ? [value as string] : [] }));
                        }}
                    />

                    <MultiselectAutoComplete
                        label="Night Shift"
                        name="nightShift"
                        value={filters.nightShift[0] ?? ""}
                        options={[{ label: "Yes", value: "Yes" }, { label: "No", value: "No" }]}
                        multiple={false}
                        onChange={value => {
                            setFilters(prev => ({ ...prev, nightShift: value ? [value as string] : [] }));
                        }}
                    />
                </Box>

                <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, mt: 2 }}>
                    <Button size="small" variant="contained" onClick={onReset} sx={{ textTransform: "none", backgroundColor: "#eab308", color: "#111827", "&:hover": { backgroundColor: "#ca8a04" } }}>Reset</Button>
                    <Button size="small" variant="contained" onClick={onApply} sx={{ textTransform: "none", bgcolor: "#17324d", "&:hover": { bgcolor: "#0f2032" } }}>Apply Filters</Button>
                </Box>

                {chips.length > 0 ? (
                    <Paper elevation={0} sx={{ mt: 2, p: 1.5, border: "1px solid #e2e8f0", borderRadius: 3, bgcolor: "#fff" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", width: "100%" }}>
                            <Typography variant="caption" sx={{ fontWeight: 800, color: "#17324d", whiteSpace: "nowrap" }}>
                                Active Filters:
                            </Typography>

                            {chips.map((chip, index) => (
                                <Chip
                                    key={`${chip.type}-${chip.value ?? index}`}
                                    size="small"
                                    label={chip.label}
                                    onDelete={() => removeFilter(chip.type, chip.value)}
                                />
                            ))}

                            <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap", ml: "auto" }}>
                                {recordCount} records found
                            </Typography>
                        </Box>
                    </Paper>
                ) : null}
            </Paper>
        </LocalizationProvider>
    );
}