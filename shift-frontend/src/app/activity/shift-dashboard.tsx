import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isCancel } from "axios";
import { Alert, Box, Card, Chip, CircularProgress, IconButton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import AssessmentIcon from "@mui/icons-material/Assessment";
import dayjs from "dayjs";
import { useDispatch, useSelector } from "react-redux";
import ColumnChart from "../../components/ColumnChart";
import PieChart from "../../components/PieChart";
import GaugeChart from "../../components/GaugeChart";
import DashboardChartCard from "../../components/DashboardChartCard";
import DashboardStatTiles, { type TileType } from "../../components/DashboardStatTiles";
import ShiftDrilldownDialog from "./ShiftDrilldownDialog";
import DashboardFilterBar, { type ShiftDashboardFilters } from "./dashboard-filter";
import { getCreationTrends, getShiftSummary, searchShifts, type ShiftAnalyticsFilterParams } from "../shift-api";
import { getDate, getTrendDateRange } from "../filterUtils";
import type { ShiftResponse } from "../../types/shift";
import type { ChartEngine, DrilldownPayload, ShiftAnalytics, TableBreakdownRow } from "../../types/chartTypes";
import type { AppDispatch } from "../../redux/store";
import { fetchShiftDropdownOptions, selectFreshDropdownOptions } from "../../redux/cacheSlice";

const defaultFilters = (): ShiftDashboardFilters => ({
    search: "",
    shiftTypes: [],
    status: [],
    nightShift: [],
    createdDateFrom: getDate(7),
    createdDateTo: getDate(),
});

const toPct = (count: number, total: number) => `${((count / (total || 1)) * 100).toFixed(1)}%`;

export default function ShiftDashboard() {
    const dispatch = useDispatch<AppDispatch>();
    const dropdownOptions = useSelector(selectFreshDropdownOptions);
    const [engine, setEngine] = useState<ChartEngine>("recharts");
    const [analytics, setAnalytics] = useState<ShiftAnalytics | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [summaryCounts, setSummaryCounts] = useState<{
        total: number;
        active: number;
        inactive: number;
        night: number;
    } | null>(null);

    const [filters, setFilters] = useState<ShiftDashboardFilters>(defaultFilters);
    const [appliedFilters, setAppliedFilters] = useState<ShiftDashboardFilters>(defaultFilters);
    const [trendLevel, setTrendLevel] = useState<"YEARLY" | "MONTHLY" | "WEEKLY" | "DAILY">("YEARLY");
    const [drilldown, setDrilldown] = useState<DrilldownPayload | null>(null);
    const [drilldownShifts, setDrilldownShifts] = useState<ShiftResponse[]>([]);
    const [drilldownLoading, setDrilldownLoading] = useState(false);
    const [drilldownOpen, setDrilldownOpen] = useState(false);
    const [drilldownTotalCount, setDrilldownTotalCount] = useState(0);
    const [drilldownPage, setDrilldownPage] = useState(0);
    const [drilldownPageSize, setDrilldownPageSize] = useState(10);
    const [drilldownSearchParams, setDrilldownSearchParams] = useState<Record<string, unknown>>({});
    const lastAppliedFiltersRef = useRef<string | null>(null);

    useEffect(() => {
        void dispatch(fetchShiftDropdownOptions());
    }, [dispatch]);

    const buildFilterParams = useCallback(
        (active: ShiftDashboardFilters): ShiftAnalyticsFilterParams => ({
            shiftType: active.shiftTypes.length? active.shiftTypes: undefined,
            status:
                active.status.length === 1? active.status[0] === "Active" : undefined,
            nightShift:
                active.nightShift.length === 1 ? active.nightShift[0] === "Yes": undefined,
            createdDateFrom: active.createdDateFrom || undefined,
            createdDateTo: active.createdDateTo || undefined,
        }),
        []
    );

    const fetchCreationTrends = async (
        level: "YEARLY" | "MONTHLY" | "WEEKLY" | "DAILY",
        active: ShiftDashboardFilters = appliedFilters
    ) => {
        const response = await getCreationTrends( level, buildFilterParams(active) );
        setTrendLevel(level);
        setAnalytics((prev) => ({
            ...(prev ?? {
                total: 0,
                active: 0,
                inactive: 0,
                shiftsByType: [],
                nightDistribution: [],
            }),
            creationTrends: response.data ?? [],
        }));
    };

    const fetchDashboardCounts = useCallback(async () => {
        try {
            const { data } = await getShiftSummary({});
            setSummaryCounts({
                total: data.total,
                active: data.active,
                inactive: data.inactive,
                night: data.nightShift,
            });
        } catch (err) {
            if (!isCancel(err)) {
                console.error("Failed to load dashboard counts:", err);
            }
        }
    }, []);

    const fetchAnalytics = useCallback(
        async (active: ShiftDashboardFilters) => {
            try {
                const { data } = await getShiftSummary(
                    buildFilterParams(active)
                );
                const shiftsByType = Object.keys(data.shiftsByType ?? {}).map(
                    (name) => ({
                        name,
                        count: data.shiftsByType[name] ?? 0,
                        active: data.activeByType?.[name] ?? 0,
                        inactive: data.inactiveByType?.[name] ?? 0,
                    })
                );
                const nightCount = data.nightShift ?? 0;
                const total = data.total ?? 0;
                setAnalytics((prev) => ({
                    total,
                    active: data.active ?? 0,
                    inactive: data.inactive ?? 0,
                    shiftsByType,
                    nightDistribution: [
                        { name: "Night Shift", count: nightCount },
                        { name: "Day Shift", count: total - nightCount },
                    ],
                    creationTrends: prev?.creationTrends ?? [],
                }));
            } catch (err) {
                if (!isCancel(err)) {
                    console.error("Failed to load analytics:", err);
                }
            }
        },
        [buildFilterParams]
    );

    const loadInitialDashboard = useCallback(
        async (active: ShiftDashboardFilters) => {
            setLoading(true);
            setFailed(false);
            lastAppliedFiltersRef.current = JSON.stringify(active);
            try {
                await Promise.all([
                    fetchDashboardCounts(),
                    fetchCreationTrends("YEARLY", active),
                    fetchAnalytics(active),
                ]);
            } catch (err) {
                if (!isCancel(err)) {
                    console.error("Failed to load dashboard:", err);
                    setFailed(true);
                }
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [fetchDashboardCounts, fetchAnalytics]
    );

    useEffect(() => {
        const def = defaultFilters();
        setFilters(def);
        setAppliedFilters(def);
        void loadInitialDashboard(def);
    }, [loadInitialDashboard]);

    const runFilterQuery = ( nextFilters: ShiftDashboardFilters,syncMode: "applied" | "both" | "none" = "applied") => {
        const key = JSON.stringify(nextFilters);
        if (key === lastAppliedFiltersRef.current) return;
        lastAppliedFiltersRef.current = key;
        if (syncMode === "both") {
            setFilters(nextFilters);
        }
        if (syncMode !== "none") {
            setAppliedFilters(nextFilters);
        }
        setLoading(true);
        void Promise.all([
            fetchAnalytics(nextFilters),
            fetchCreationTrends(trendLevel, nextFilters),
        ]).finally(() => setLoading(false));
    };

    const handleApplyFilters = () => {
        const today = getDate();
        const {createdDateFrom: fromDate, createdDateTo: toDate,} = filters;
        if (
            (fromDate && fromDate > today) ||
            (toDate && toDate > today) ||
            (fromDate && toDate && fromDate > toDate)
        ) {
            return;
        }
        runFilterQuery({ ...filters }, "applied");
    };

    const handleResetFilters = () => {
        const def = defaultFilters();
        setFilters(def);
        runFilterQuery(def, "applied");
    };

    const handleTileClick = (type: TileType) => {
        const baseDates = {
            createdDateFrom: appliedFilters.createdDateFrom,
            createdDateTo: appliedFilters.createdDateTo,
        };

        const nextFilters: ShiftDashboardFilters =
            type === "total"
                ? {
                    search: "",
                    shiftTypes: [],
                    status: [],
                    nightShift: [],
                    createdDateFrom: "",
                    createdDateTo: "",
                }
                : type === "night"
                    ? {
                        ...appliedFilters,
                        status: [],
                        nightShift: ["Yes"],
                        ...baseDates,
                    }
                    : {
                        ...appliedFilters,
                        status: [
                            type === "active" ? "Active" : "Inactive",
                        ],
                        nightShift: [],
                        ...baseDates,
                    };
        runFilterQuery(nextFilters, "both");
    };

    const handleRefresh = () => {
        const def = defaultFilters();
        setRefreshing(true);
        setFilters(def);
        setAppliedFilters(def);
        setDrilldown(null);
        setDrilldownOpen(false);
        void dispatch(fetchShiftDropdownOptions());
        void loadInitialDashboard(def);
    };

    const fetchDrilldownPage = useCallback(
        async ( params: Record<string, unknown>, page: number, pageSize: number ) => {
            setDrilldownLoading(true);
            try {
                const { data } = await searchShifts( params, page, pageSize,"id,asc" );
                setDrilldownShifts(data?.content ?? []);
                setDrilldownTotalCount(data?.totalElements ?? 0);
                setDrilldownPage(page);
                setDrilldownPageSize(pageSize);
            } catch (err) {
                if (!isCancel(err)) {
                    console.error("Failed to fetch drilldown data:", err);
                    setDrilldownShifts([]);
                    setDrilldownTotalCount(0);
                }
            } finally {
                setDrilldownLoading(false);
            }
        },
        []
    );

    const handleDrilldown = useCallback(
        async (payload: DrilldownPayload) => {
            setDrilldown(payload);
            setDrilldownShifts([]);
            setDrilldownOpen(true);
            const searchParams: Record<string, unknown> = {
                ...(appliedFilters.shiftTypes.length ? { shiftType: appliedFilters.shiftTypes } : {}),
                ...(appliedFilters.status.length === 1 ? { status: appliedFilters.status[0] === "Active" } : {}),
                ...(appliedFilters.nightShift.length === 1 ? { nightShift: appliedFilters.nightShift[0] === "Yes" } : {}),
                ...(appliedFilters.createdDateFrom ? { createdDateFrom: appliedFilters.createdDateFrom } : {}),
                ...(appliedFilters.createdDateTo ? { createdDateTo: appliedFilters.createdDateTo } : {}),
            };

            if (payload.source === "status") {
                searchParams.status = String(payload.value).toLowerCase() === "active";
            } else if (payload.source === "type") {
                searchParams.shiftType = [payload.value];
                if (  payload.field === "active" || payload.field === "inactive" ) {
                    searchParams.status = payload.field === "active";
                }
            } else if (payload.source === "night") {
                searchParams.nightShift = payload.value === "Night Shift";
            } else if (payload.source === "trends") {
                const { from, to } = getTrendDateRange(
                    String(payload.value ?? "")
                );

                if (from) {
                    searchParams.createdDateFrom =
                        appliedFilters.createdDateFrom &&
                        appliedFilters.createdDateFrom > from ? appliedFilters.createdDateFrom : from;
                }

                if (to) {
                    searchParams.createdDateTo =
                        appliedFilters.createdDateTo &&
                        appliedFilters.createdDateTo < to ? appliedFilters.createdDateTo : to;
                }
            }
            setDrilldownSearchParams(searchParams);
            await fetchDrilldownPage(searchParams, 0, 10);
        },
        [appliedFilters, fetchDrilldownPage]
    );

    const tableData = useMemo(() => {
        if (!analytics) {
            return {
                trends: [],
                type: [],
                status: [],
                typeStatus: [],
                night: [],
            } as Record<string, TableBreakdownRow[]>;
        }

        return {
            trends: (analytics.creationTrends ?? []).map((item) => ({
                category: item.period,
                count: item.count,
            })),

            type: (analytics.shiftsByType ?? []).map((item) => ({
                category: item.name,
                count: item.count,
                percentage: toPct(item.count, analytics.total),
            })),

            status: [
                {
                    category: "Active",
                    count: analytics.active,
                    percentage: toPct(analytics.active, analytics.total),
                },
                {
                    category: "Inactive",
                    count: analytics.inactive,
                    percentage: toPct(analytics.inactive, analytics.total),
                },
            ],
            typeStatus: (analytics.shiftsByType ?? []).map((item) => ({
                category: item.name,
                active: item.active,
                inactive: item.inactive,
                count: item.active + item.inactive,
            })),

            night: (analytics.nightDistribution ?? []).map((item) => ({
                category: item.name,
                count: item.count,
                percentage: toPct(item.count, analytics.total),
            })),
        };
    }, [analytics]);

    const selectedTile: TileType | undefined = useMemo(() => {
        if ( appliedFilters.nightShift.length === 1 && appliedFilters.nightShift[0] === "Yes" ) {
            return "night";
        }
        if (appliedFilters.status.length === 1) {
            return appliedFilters.status[0] === "Active" ? "active" : "inactive";
        }
        if ( !appliedFilters.status.length && !appliedFilters.nightShift.length && !appliedFilters.shiftTypes.length) {
            return "total";
        }
        return undefined;
    }, [appliedFilters]);

    const dateBadgeLabel =
        appliedFilters.createdDateFrom || appliedFilters.createdDateTo
            ? `From: ${ appliedFilters.createdDateFrom ? dayjs(appliedFilters.createdDateFrom).format("DD-MM-YYYY")  : "Start" }  
               To: ${ appliedFilters.createdDateTo ? dayjs(appliedFilters.createdDateTo).format("DD-MM-YYYY") : "Now" }`
            : "All Time Records";

    return (
        <>
            {/* Header */}
            <Card elevation={0} className="shift-dash-header">
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                    <Box className="shift-dash-header-icon">
                        <AssessmentIcon sx={{ fontSize: 26 }} />
                    </Box>
                    <Box>
                        <Typography variant="h5" className="shift-dash-title">
                            Dashboard
                        </Typography>
                        <Typography variant="body2" className="shift-dash-subtitle">
                            Shift analytics, performance trends, and operational breakdown
                        </Typography>
                    </Box>
                </Stack>

                <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1.5} useFlexGap
                    sx={{ alignItems: { xs: "flex-start", sm: "center" }, flexWrap: "wrap" }}
                >
                    <Chip size="small" className="shift-dash-date-chip" label={dateBadgeLabel} />
                    <Tooltip title="Refresh Dashboard">
                        <IconButton 
                            size="small" 
                            onClick={handleRefresh} 
                            className="shift-dash-refresh-btn" >
                            <RefreshIcon className={`shift-dash-refresh-icon ${refreshing ? "shift-dash-refresh-icon--spin" : ""}`} />
                        </IconButton>
                    </Tooltip>

                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Typography 
                            variant="caption" 
                            sx={{ fontWeight: 700, color: "text.secondary", display: { xs: "none", lg: "inline" } }} >
                            Engine:
                        </Typography>
                        <ToggleButtonGroup
                            size="small"
                            exclusive
                            value={engine}
                            onChange={(_, next: ChartEngine | null) => {
                                if (next) setEngine(next);
                            }}
                            className="shift-dash-engine-group"
                        >
                            <ToggleButton value="recharts">React Charts</ToggleButton>
                            <ToggleButton value="amcharts">AmCharts</ToggleButton>
                            <ToggleButton value="apexcharts">ApexCharts</ToggleButton>
                        </ToggleButtonGroup>
                    </Box>
                </Stack>
            </Card>

            {failed && (
                <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                    Failed to load dashboard data. Please verify your connection or try again.
                </Alert>
            )}
            <DashboardStatTiles
                total={summaryCounts?.total ?? 0}
                active={summaryCounts?.active ?? 0}
                inactive={summaryCounts?.inactive ?? 0}
                night={summaryCounts?.night ?? 0}
                selectedTile={selectedTile}
                onTileClick={handleTileClick}
            />
            <DashboardFilterBar
                filters={filters}
                appliedFilters={appliedFilters}
                setFilters={setFilters}
                setAppliedFilters={setAppliedFilters}
                onApply={handleApplyFilters}
                onReset={handleResetFilters}
                onRemoveChip={(next) => runFilterQuery(next, "none")}
                optionsData={dropdownOptions}
                recordCount={analytics?.total ?? 0}
            />
            {loading && !analytics ? (
                <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", py: 10 }}>
                    <CircularProgress size={48} sx={{ color: "#17324d" }} />
                </Box>
            ) : analytics ? (
                <Box className="shift-dash-charts">
                    <DashboardChartCard
                        title="Shift Creation Trends"
                        subtitle="Growth trajectory and timeline distribution"
                        tableColumns={[
                            { key: "category", label: "Date / Period" },
                            { key: "count", label: "Shifts Created", isCount: true },
                        ]}
                        tableData={tableData.trends}
                        onCountClick={(row) => {
                            void handleDrilldown({
                                source: "trends",
                                title: `Shifts Created on ${row.category}`,
                                label: String(row.category),
                                value: String(row.category),
                                count: Number(row.count ?? 0),
                            });
                        }}
                    >
                        <ColumnChart
                            title="Shift Creation Trends"
                            data={analytics.creationTrends}
                            categoryField="period"
                            valueFields={[{ field: "count", name: "Shifts", color: "#1976d2" }]}
                            drillDown
                            engine={engine}
                            onTrendLevelChange={fetchCreationTrends}
                            onBarClick={(cat) => {
                                void handleDrilldown({
                                    source: "trends",
                                    title: `Shifts Created on ${cat}`,
                                    label: cat, value: cat,
                                });
                            }}
                        />
                    </DashboardChartCard>
                    <Box className="shift-dash-charts-grid">
                        <DashboardChartCard
                            title="Shifts by Type"
                            subtitle="Distribution across shift classifications"
                            tableColumns={[
                                { key: "category", label: "Shift Type" },
                                { key: "count", label: "Shift Count", isCount: true },
                                { key: "percentage", label: "Share" },
                            ]}
                            tableData={tableData.type}
                            onCountClick={(row) => {
                                void handleDrilldown({
                                    source: "type",
                                    title: `Shifts — ${row.category}`,
                                    label: String(row.category),
                                    value: String(row.category),
                                    count: Number(row.count ?? 0),
                                });
                            }}
                        >
                            <ColumnChart
                                title="Shifts by Type"
                                data={analytics.shiftsByType.map((item) => ({ category: item.name, count: item.count, }))}
                                categoryField="category"
                                valueFields={[{ field: "count", name: "Shifts", color: "#2563eb" }]}
                                engine={engine}
                            />
                        </DashboardChartCard>
                        <DashboardChartCard
                            title="Overall Active Percentage"
                            subtitle="Active vs inactive shift ratio"
                            tableColumns={[
                                { key: "category", label: "Category" },
                                { key: "count", label: "Count", isCount: true },
                                { key: "percentage", label: "Percentage" },
                            ]}
                            tableData={tableData.status}
                            onCountClick={(row) => {
                                void handleDrilldown({
                                    source: "status",
                                    title: `${row.category} Shifts`,
                                    label: String(row.category),
                                    value: String(row.category),
                                    count: Number(row.count ?? 0),
                                });
                            }}
                        >
                            <GaugeChart
                                title="Active Share"
                                value={analytics.total ? (analytics.active / analytics.total) * 100 : 0}
                                max={100}
                                suffix="% Active"
                                engine={engine}
                            />
                        </DashboardChartCard>
                        <DashboardChartCard
                            title="Active vs Inactive by Shift Type"
                            subtitle="Operational status distribution for each shift type"
                            tableColumns={[
                                { key: "category", label: "Shift Type" },
                                { key: "active", label: "Active", isCount: true },
                                { key: "inactive", label: "Inactive", isCount: true },
                                { key: "count", label: "Total Shifts", isCount: true },
                            ]}
                            tableData={tableData.typeStatus}
                            onCountClick={(row, fieldKey) => {
                                const isAct = fieldKey === "active";
                                const isTot = fieldKey === "count";

                                void handleDrilldown({
                                    source: "type",
                                    title: `${isTot ? "All" : isAct ? "Active" : "Inactive"} Shifts in ${row.category}`,
                                    label: String(row.category),
                                    value: String(row.category),
                                    field: isTot ? undefined : fieldKey,
                                    count: Number(row[fieldKey] ?? 0),
                                });
                            }}
                        >
                            <ColumnChart
                                title="Active vs Inactive by Shift Type"
                                data={analytics.shiftsByType.map((item) => ({
                                    category: item.name,
                                    active: item.active,
                                    inactive: item.inactive,
                                }))}
                                categoryField="category"
                                valueFields={[
                                    { field: "active", name: "Active", color: "#2e7d32" },
                                    { field: "inactive", name: "Inactive", color: "#d32f2f" },
                                ]}
                                stacked
                                engine={engine}
                            />
                        </DashboardChartCard>
                        <DashboardChartCard
                            title="Night Shift Distribution"
                            subtitle="Night and day shift share"
                            tableColumns={[
                                { key: "category", label: "Category" },
                                { key: "count", label: "Shift Count", isCount: true },
                                { key: "percentage", label: "Share" },
                            ]}
                            tableData={tableData.night}
                            onCountClick={(row) => {
                                void handleDrilldown({
                                    source: "night",
                                    title: `${row.category} Records`,
                                    label: String(row.category),
                                    value: String(row.category),
                                    count: Number(row.count ?? 0),
                                });
                            }}
                        >
                            <PieChart
                                title="Night Shift Distribution"
                                data={analytics.nightDistribution.map((item) => ({
                                    category: item.name,
                                    count: item.count,
                                }))}
                                categoryField="category"
                                valueField="count"
                                engine={engine}
                            />
                        </DashboardChartCard>
                    </Box>
                </Box>
            ) : null}
            <ShiftDrilldownDialog
                open={drilldownOpen}
                onClose={() => setDrilldownOpen(false)}
                title={drilldown?.title ?? "Shift Records"}
                subtitle={drilldown ? `Filtered by ${drilldown.label}` : undefined}
                shifts={drilldownShifts}
                loading={drilldownLoading}
                totalCount={drilldownTotalCount}
                page={drilldownPage}
                pageSize={drilldownPageSize}
                onPageChange={(page, pageSize) => { void fetchDrilldownPage(drilldownSearchParams, page, pageSize); }}
            />
        </>
    );
}
