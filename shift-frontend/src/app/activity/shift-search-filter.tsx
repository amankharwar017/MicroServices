import type { ChangeEvent, KeyboardEvent } from "react";
import { Box, Button, Card, CardContent, Paper, Typography } from "@mui/material";
import FilterListIcon from "@mui/icons-material/FilterList";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs, { type Dayjs } from "dayjs";
import TextField from "../../components/TextField";
import MultiselectAutoComplete from "../../components/MultiselectAutoComplete";
import { buildActiveFilterChips, getDate, getSearchDateErrors, type ActiveFilterChip, type ShiftSearchFormData,} from "../filterUtils";

export type { ActiveFilterChip, ShiftSearchFormData };

interface ShiftSearchFormProps {
  filters: ShiftSearchFormData;
  setFilters: React.Dispatch<React.SetStateAction<ShiftSearchFormData>>;
  setInvalidDates: React.Dispatch<React.SetStateAction<{ createdDateFrom: boolean; createdDateTo: boolean }>>;
  onApply: () => void;
  onReset: () => void;
  onClearSearch: () => void;
  showMoreFilters: boolean;
  setShowMoreFilters: React.Dispatch<React.SetStateAction<boolean>>;
  showSearchText?: boolean;
  dashboardLayout?: boolean;
  optionsData: {
    shiftTypeOptions: { label: string; value: string }[];
    nightShiftOptions: { label: string; value: string }[];
    statusOptions: { label: string; value: string }[];
  };
  renderChips?: (chips: ActiveFilterChip[]) => React.ReactNode;
  renderBelowFilters?: React.ReactNode;
}

export default function ShiftSearchForm({ filters, setFilters, setInvalidDates, onApply, onReset, onClearSearch, showMoreFilters, setShowMoreFilters, showSearchText = true, dashboardLayout = false, optionsData, renderChips, renderBelowFilters,}: ShiftSearchFormProps) {
  const shiftTypeOptions = optionsData.shiftTypeOptions
    .map((option) => option.value)
    .filter((value) => value.toLowerCase() !== "all");

  const updateFilters = (patch: Partial<ShiftSearchFormData>) =>
    setFilters((prev) => ({ ...prev, ...patch }));

  const handleDateChange = (field: "createdDateFrom" | "createdDateTo", value: Dayjs | null) => {
    if (value && !value.isValid()) {
      setInvalidDates((prev) => ({ ...prev, [field]: true }));
      return;
    }
    setInvalidDates((prev) => ({ ...prev, [field]: false }));
    updateFilters({ [field]: value ? value.format("YYYY-MM-DD") : "" });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onApply();
    }
  };

  const handleShiftTypeChange = (value: string | string[]) => {
    const selected = Array.isArray(value) ? value : value ? [value] : [];
    const next = selected.includes("All")
      ? filters.shiftType.length === shiftTypeOptions.length ? [] : shiftTypeOptions
      : selected.filter((type) => shiftTypeOptions.includes(type));
    updateFilters({ shiftType: next });
  };

  const dateErrors = getSearchDateErrors(filters);
  const chips = buildActiveFilterChips(filters);

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Paper 
          className="dashboard-search-summary" 
          elevation={1} 
          sx={{ display: "flex", flexDirection: "column", gap: 0.5, alignItems: "stretch", width: "100%", p: 0.5, mb: 0.5, border: "1px solid #e2e8f0", borderRadius: "8px", backgroundColor: "#ffffff" }}
      >
        <Box sx={{ display: "grid", gridTemplateColumns: dashboardLayout ? "1fr" : { xs: "1fr", lg: "1.2fr 1fr" }, gap: 2, alignItems: "start", width: "100%" }}>
          <Card elevation={0} className="shift-search-card" sx={{ backgroundColor: "#ffffff !important" }}>
            <CardContent className="shift-search-card-content" sx={{ backgroundColor: "#ffffff !important", p: dashboardLayout ? "0 !important" : undefined }}>
              <Box className="shift-search-header">
                <Typography variant="h6" className="shift-search-title">Search Filters</Typography>
              </Box>
              <Card elevation={0} className="shift-search-card" sx={{ backgroundColor: "#ffffff !important", m: 0, p: 0 }}>
                <CardContent className="shift-search-card-content" sx={{ backgroundColor: "#ffffff !important", p: dashboardLayout ? "0 !important" : undefined }}>
                  <Box sx={{ display: dashboardLayout ? "grid" : "block", gridTemplateColumns: dashboardLayout ? "repeat(5, minmax(0, 1fr))" : undefined, gap: dashboardLayout ? 1.5 : undefined, alignItems: "end" }}>
                    <Box className="shift-search-fields" sx={{ position: "relative", display: dashboardLayout ? "contents" : undefined }} onKeyDown={handleKeyDown}>
                      {showSearchText && (
                        <TextField
                          label="Shift Code / Shift Name"
                          name="searchText"
                          value={filters.searchText}
                          onChange={(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => updateFilters({ searchText: e.target.value })}
                          endIcon={
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                              {filters.searchText.trim() && <CloseIcon onClick={onClearSearch} sx={{ cursor: "pointer", fontSize: 20, color: "#64748b" }} />}
                              <SearchIcon onClick={onApply} sx={{ color: "#f8fcff", bgcolor: "#01070c", borderRadius: "50%", padding: "3px", cursor: "pointer" }} />
                            </Box>
                          }
                        />
                      )}
                      <Box className="shift-search-date-field">
                        <Typography className="shift-search-date-label">From Date</Typography>
                        <DatePicker
                          value={filters.createdDateFrom ? dayjs(filters.createdDateFrom) : null}
                          onChange={(value) => handleDateChange("createdDateFrom", value)}
                          shouldDisableDate={(date) => date.isAfter(dayjs(getDate()), "day") || Boolean(filters.createdDateTo && date.isAfter(dayjs(filters.createdDateTo), "day"))}
                          format="DD-MM-YYYY"
                          slotProps={{
                            actionBar: { actions: ["today"] },
                            textField: { size: "small", fullWidth: true, error: dateErrors.fromDateError, helperText: dateErrors.fromDateHelperText },
                          }}
                        />
                      </Box>
                      <Box className="shift-search-date-field">
                        <Typography className="shift-search-date-label">To Date</Typography>
                        <DatePicker
                          value={filters.createdDateTo ? dayjs(filters.createdDateTo) : null}
                          onChange={(value) => handleDateChange("createdDateTo", value)}
                          shouldDisableDate={(date) => date.isAfter(dayjs(getDate()), "day") || Boolean(filters.createdDateFrom && date.isBefore(dayjs(filters.createdDateFrom), "day"))}
                          format="DD-MM-YYYY"
                          slotProps={{
                            actionBar: { actions: ["today"] },
                            textField: { size: "small", fullWidth: true, error: dateErrors.toDateFutureError, helperText: dateErrors.toDateHelperText },
                          }}
                        />
                      </Box>
                    </Box>
                    {showMoreFilters && (
                      <Box className="shift-search-more-filters" onKeyDown={handleKeyDown} sx={dashboardLayout ? { display: "contents" } : undefined}>
                        <MultiselectAutoComplete 
                               label="Shift Type" 
                               name="shiftType" 
                               value={filters.shiftType} 
                               multiple 
                               options={[{ label: "All", value: "All" }, ...shiftTypeOptions.map((type) => ({ label: type, value: type }))]} 
                               onChange={handleShiftTypeChange} 
                          />
                        <Box className="shift-search-options" sx={{ display: "flex", gap: 1, flexWrap: "nowrap", minWidth: 0 }}>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <MultiselectAutoComplete 
                               label="Night Shift" 
                               name="nightShift" 
                               value={filters.nightShift} 
                               multiple={false} 
                               disableClearable 
                               options={optionsData.nightShiftOptions} 
                               onChange={(val) => updateFilters({ nightShift: String(Array.isArray(val) ? val[0] ?? "all" : val) })} 
                            />
                          </Box>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <MultiselectAutoComplete 
                               label="Status" 
                               name="status" 
                               value={filters.status === null ? "all" : filters.status ? "true" : "false"} 
                               multiple={false} 
                               disableClearable 
                               options={optionsData.statusOptions} 
                               onChange={(val) => { const selected = Array.isArray(val) ? val[0] : val; updateFilters({ status: selected === "all" ? null : selected === "true" }); }} 
                            />
                          </Box>
                        </Box>
                      </Box>
                    )}
                    <Box className="shift-search-actions" sx={dashboardLayout ? { gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end !important" } : undefined}>
                      <Button 
                          variant="contained" 
                          onClick={onApply} 
                          className="shift-search-button"
                        >Search
                      </Button>
                      {!dashboardLayout && (
                        <Box className="shift-search-more-filter-button">
                          <Button 
                              variant="text" 
                              startIcon={<FilterListIcon />} 
                              onClick={() => setShowMoreFilters((prev) => !prev)}>{showMoreFilters ? "Hide Filters" : "More Filters"}
                          </Button>
                        </Box>
                      )}
                      <Button 
                            type="button" 
                            variant="contained" 
                            size="small" 
                            onClick={onReset} 
                            sx={{ backgroundColor: "#eab308", color: "#111827", "&:hover": { backgroundColor: "#ca8a04" }, fontSize: "0.7rem", minWidth: "auto", padding: "6px 12px" }}
                            >Reset
                      </Button>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
          {renderBelowFilters}
        </Box>
        {renderChips?.(chips)}
      </Paper>
    </LocalizationProvider>
  );
}
