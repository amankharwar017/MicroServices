import dayjs from "dayjs";

export type SearchData = Record<string, any>;

export interface ShiftSearchFormData {
  searchText: string;
  shiftType: string[];
  nightShift: string;
  status: boolean | null;
  createdDateFrom: string;
  createdDateTo: string;
}

export interface ShiftDashboardFilters {
  search?: string;
  shiftTypes: string[];
  status: string[];
  nightShift: string[];
  createdDateFrom: string;
  createdDateTo: string;
}

export type DashboardFilterChip = { label: string; type: string; value?: string };

export const getDate = (daysAgo = 0): string => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export const createInitialSearchFormData = (): ShiftSearchFormData => ({
  searchText: "",
  shiftType: [],
  nightShift: "all",
  status: true,
  createdDateFrom: getDate(7),
  createdDateTo: getDate(),
});

export const hasInvalidSearchDateRange = (
  data: ShiftSearchFormData,
  invalid: { createdDateFrom: boolean; createdDateTo: boolean }
): boolean => {
  const today = getDate();
  const { createdDateFrom: fromDate, createdDateTo: toDate } = data;
  return (
    invalid.createdDateFrom ||
    invalid.createdDateTo ||
    Boolean(fromDate && fromDate > today) ||
    Boolean(toDate && toDate > today) ||
    Boolean(fromDate && toDate && fromDate > toDate)
  );
};

export const buildShiftSearchFilters = (
  data: ShiftSearchFormData,
  mode: "beginning" | "date"
): SearchData => {
  const filters: SearchData = {};
  if (data.searchText.trim()) filters.searchText = data.searchText.trim();
  if (mode === "date") {
    if (data.createdDateFrom) filters.createdDateFrom = data.createdDateFrom;
    if (data.createdDateTo) filters.createdDateTo = data.createdDateTo;
  }
  if (data.shiftType.length > 0) filters.shiftType = [...data.shiftType];
  if (data.nightShift !== "all") filters.nightShift = data.nightShift === "true";
  if (data.status !== null) filters.status = data.status;
  return filters;
};

const filterLabels: Record<string, string> = {
  searchText: "Search",
  shiftCode: "Shift Code",
  shiftName: "Shift Name",
  shiftType: "Shift Type",
  status: "Status",
  nightShift: "Night Shift",
  createdDateFrom: "Created From",
  createdDateTo: "Created To",
};

const formatFilterValue = (key: string, value: unknown): string => {
  if (typeof value === "boolean") {
    if (key === "status") return value ? "Active" : "Inactive";
    if (key === "nightShift") return value ? "Yes" : "No";
  }
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return dayjs(value).format("DD-MM-YYYY");
  }
  return String(value);
};

export type ActiveFilterChip = {
  key: string;
  itemValue?: string;
  label: string;
  value: string;
};

export const buildActiveFilterChips = (data: ShiftSearchFormData): ActiveFilterChip[] =>
  Object.entries(buildShiftSearchFilters(data, "date"))
    .filter(([key, value]) => key !== "searchText" && value !== undefined && value !== null && value !== "" && !(Array.isArray(value) && value.length === 0))
    .flatMap(([key, value]) => {
      const label = filterLabels[key] ?? key.replace(/([A-Z])/g, " $1").replace(/^./, letter => letter.toUpperCase());
      if (Array.isArray(value)) return value.map(item => ({ key, itemValue: String(item), label, value: String(item) }));
      return [{ key, label, value: formatFilterValue(key, value) }];
    });

export const getSearchDateErrors = (data: ShiftSearchFormData) => {
  const todayStr = getDate();
  const toDateFutureError = Boolean(data.createdDateTo && data.createdDateTo > todayStr);
  const fromDateGreaterError = Boolean(data.createdDateFrom && data.createdDateTo && data.createdDateFrom > data.createdDateTo);
  const fromDateFutureError = Boolean(data.createdDateFrom && data.createdDateFrom > todayStr);
  return {
    fromDateError: fromDateGreaterError || fromDateFutureError,
    fromDateHelperText: fromDateGreaterError
      ? "From date cannot be greater than To date"
      : fromDateFutureError
        ? "You cannot select future date"
        : "",
    toDateFutureError,
    toDateHelperText: toDateFutureError ? "You cannot select future date" : "",
  };
};

export const removeSearchFilter = (
  data: ShiftSearchFormData,
  initialFormData: ShiftSearchFormData,
  key: string,
  value?: string
): ShiftSearchFormData => {
  const next = { ...data };
  if (key === "shiftType" && value !== undefined) {
    next.shiftType = next.shiftType.filter(type => type !== value);
  } else if (key === "searchText") {
    next.searchText = "";
  } else if (key === "createdDateFrom") {
    next.createdDateFrom = initialFormData.createdDateFrom;
  } else if (key === "createdDateTo") {
    next.createdDateTo = initialFormData.createdDateTo;
  } else if (key === "nightShift") {
    next.nightShift = "all";
  } else if (key === "status") {
    next.status = null;
  }
  return next;
};

export const getDashboardFilterChips = (appliedFilters: ShiftDashboardFilters): DashboardFilterChip[] => {
  const chips: DashboardFilterChip[] = [];
  appliedFilters.shiftTypes.forEach(value => chips.push({ label: `Shift Type: ${value}`, type: "shiftType", value }));
  appliedFilters.status.forEach(value => chips.push({ label: `Status: ${value}`, type: "status", value }));
  appliedFilters.nightShift.forEach(value => chips.push({ label: `Night Shift: ${value}`, type: "nightShift", value }));
  if (appliedFilters.createdDateFrom) {
    chips.push({ label: `From: ${dayjs(appliedFilters.createdDateFrom).format("DD-MM-YYYY")}`, type: "createdDateFrom", value: appliedFilters.createdDateFrom });
  }
  if (appliedFilters.createdDateTo) {
    chips.push({ label: `To: ${dayjs(appliedFilters.createdDateTo).format("DD-MM-YYYY")}`, type: "createdDateTo", value: appliedFilters.createdDateTo });
  }
  return chips;
};

export const getTrendDateRange = (period: string): { from?: string; to?: string } => {
  if (/^\d{4}$/.test(period)) return { from: `${period}-01-01`, to: `${period}-12-31` };
  if (/^\d{4}-\d{2}$/.test(period)) {
    return { from: `${period}-01`, to: dayjs(period, "YYYY-MM").endOf("month").format("YYYY-MM-DD") };
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(period)) return { from: period, to: period };
  const weeklyMatch = /^(\d{4})-W(\d{2})$/.exec(period);
  if (weeklyMatch) {
    const fourthJanuary = dayjs(`${Number(weeklyMatch[1])}-01-04`);
    const weekStart = fourthJanuary.subtract((fourthJanuary.day() + 6) % 7, "day").add(Number(weeklyMatch[2]) - 1, "week");
    return { from: weekStart.format("YYYY-MM-DD"), to: weekStart.add(6, "day").format("YYYY-MM-DD") };
  }
  return {};
};

export const removeDashboardFilterChip = (
  appliedFilters: ShiftDashboardFilters,
  type: string,
  value?: string
): ShiftDashboardFilters => {
  if (type === "shiftType") return { ...appliedFilters, shiftTypes: appliedFilters.shiftTypes.filter(item => item !== value) };
  if (type === "status") return { ...appliedFilters, status: appliedFilters.status.filter(item => item !== value) };
  if (type === "nightShift") return { ...appliedFilters, nightShift: appliedFilters.nightShift.filter(item => item !== value) };
  if (type === "createdDateFrom") return { ...appliedFilters, createdDateFrom: "" };
  if (type === "createdDateTo") return { ...appliedFilters, createdDateTo: "" };
  return appliedFilters;
};
