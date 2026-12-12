import { Box, Typography, InputAdornment, IconButton } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import { MaterialReactTable, useMaterialReactTable } from "material-react-table";
import type { MRT_ColumnDef, MRT_PaginationState, MRT_SortingState, MRT_TableOptions } from "material-react-table";
import type { ReactNode } from "react";
import type { SxProps, Theme } from "@mui/material/styles";

export interface ServerSideTableConfig<TData extends object> {
  rowCount: number;
  pagination: MRT_PaginationState;
  sorting?: MRT_SortingState;
  onPaginationChange: MRT_TableOptions<TData>["onPaginationChange"];
  onSortingChange?: MRT_TableOptions<TData>["onSortingChange"];
}

export type TableVariant = "default" | "grid" | "drilldown" | "preview";

interface TableProps<TData extends object> {
  data: TData[];
  columns: MRT_ColumnDef<TData>[];
  loading?: boolean;
  getRowId?: (row: TData) => string;
  renderRowActions?: (row: TData) => ReactNode;
  title?: string;
  subtitle?: string;
  recordCount?: number;
  countText?: ReactNode;
  emptyMessage?: string;
  enableRowActions?: boolean;
  enablePagination?: boolean;
  enableTopToolbar?: boolean;
  maxHeight?: number | string;
  headerSx?: SxProps<Theme>;
  titleSx?: SxProps<Theme>;
  subtitleSx?: SxProps<Theme>;
  countSx?: SxProps<Theme>;
  serverSide?: ServerSideTableConfig<TData>;
  variant?: TableVariant;
  gridMode?: boolean;
  tableOptions?: Partial<MRT_TableOptions<TData>>;
}

const combineSx = (base: SxProps<Theme>, custom?: SxProps<Theme>): SxProps<Theme> => {
  if (!custom) return base;
  return [base, ...(Array.isArray(custom) ? custom : [custom])] as SxProps<Theme>;
};

function Table<TData extends object>({ data, columns, loading, getRowId, renderRowActions, title, subtitle, recordCount, countText, emptyMessage = "No records found", enableRowActions = false, enablePagination = true, enableTopToolbar = true, maxHeight = 500, headerSx, titleSx, subtitleSx, countSx, serverSide, variant, gridMode = false, tableOptions = {} }: TableProps<TData>) {
  const resolvedVariant: TableVariant = variant ?? (gridMode ? "grid" : "default");

  const variantOptions: Partial<MRT_TableOptions<TData>> =
    resolvedVariant === "grid"
      ? {
          displayColumnDefOptions: { "mrt-row-actions": { header: "Action", size: 150, minSize: 150 } },
          muiTablePaperProps: { elevation: 0, className: "shift-table-grid-wrapper", sx: { backgroundColor: "#ffffff", boxShadow: "none", width: "100%", maxWidth: "100%", overflow: "hidden", "&:fullscreen": { width: "100%", height: "100%", maxWidth: "100%", backgroundColor: "#ffffff", display: "flex", flexDirection: "column" }, "&:fullscreen .MuiTableContainer-root": { flex: "1 1 auto", minHeight: 0, maxHeight: "none" } } },
          muiTableContainerProps: { sx: { maxHeight, overflow: "auto", position: "relative", isolation: "isolate", scrollbarWidth: "auto", "&::-webkit-scrollbar": { width: "12px", height: "12px" }, "&::-webkit-scrollbar-track": { backgroundColor: "#e5e7eb" }, "&::-webkit-scrollbar-thumb": { backgroundColor: "#6b7280", borderRadius: "6px" }, "&::-webkit-scrollbar-thumb:hover": { backgroundColor: "#374151" }, "& thead th": { paddingTop: "6px", paddingBottom: "6px" } } },
          muiTableProps: { className: "shift-data-grid", stickyHeader: true, sx: { minWidth: 1400, borderCollapse: "separate", borderSpacing: 0 } },
          muiTableHeadCellProps: { sx: { fontSize: "0.78rem", fontWeight: 700, color: "#ffffff", backgroundColor: "#111111", borderBottom: "none", whiteSpace: "nowrap", "& .Mui-TableHeadCell-Content": { color: "#ffffff" }, "& .MuiTableSortLabel-root": { color: "#ffffff !important", opacity: 1 }, "& .MuiTableSortLabel-root:hover": { color: "#ffffff !important" }, "& .MuiTableSortLabel-icon": { color: "#ffffff !important", opacity: 1, visibility: "visible" }, "& .MuiTableSortLabel-root.Mui-active .MuiTableSortLabel-icon": { color: "#ffffff !important", opacity: 1, visibility: "visible" }, "& .MuiButtonBase-root": { color: "#ffffff" } } },
          muiTableBodyRowProps: { hover: true, sx: { "&:hover": { backgroundColor: "#f3f4f6" } } },
          muiTableBodyCellProps: { sx: { whiteSpace: "nowrap" } },
        }
      : resolvedVariant === "drilldown"
        ? {
            muiTablePaperProps: { elevation: 0, sx: { backgroundColor: "transparent", boxShadow: "none", width: "100%", height: "100%", display: "flex", flexDirection: "column", flex: 1, minHeight: 0, overflow: "hidden" } },
            muiTableContainerProps: { sx: { width: "100%", flex: 1, minHeight: 0, maxHeight: "calc(90vh - 280px)", overflowX: "auto", overflowY: "auto", "&::-webkit-scrollbar": { width: "12px", height: "12px" }, "&::-webkit-scrollbar-track": { backgroundColor: "#e5e7eb" }, "&::-webkit-scrollbar-thumb": { backgroundColor: "#6b7280", borderRadius: "6px" }, "&::-webkit-scrollbar-thumb:hover": { backgroundColor: "#374151" } } },
            muiTableProps: { sx: { minWidth: 1400, borderCollapse: "separate", borderSpacing: 0 } },
            muiTableHeadCellProps: { sx: { whiteSpace: "nowrap", fontWeight: 700, color: "#ffffff", backgroundColor: "#111111", borderBottom: "none", "& .Mui-TableHeadCell-Content": { color: "#ffffff" }, "& .MuiTableSortLabel-root": { color: "#ffffff !important" }, "& .MuiTableSortLabel-icon": { color: "#ffffff !important" }, "& .MuiButtonBase-root": { color: "#ffffff" } } },
            muiTableBodyRowProps: { hover: true },
            muiTableBodyCellProps: { sx: { whiteSpace: "nowrap", color: "#263238", fontSize: "0.78rem", py: 1, borderBottom: "1px solid #e5e7eb" } },
            muiBottomToolbarProps: { sx: { backgroundColor: "#1f2937 !important", color: "#ffffff !important", "& *": { color: "#ffffff !important" }, "& .Mui-disabled": { color: "rgba(255,255,255,0.4) !important" } } },
            muiPaginationProps: { rowsPerPageOptions: [5, 10, 20, 50], showRowsPerPage: true, shape: "rounded", sx: { color: "#ffffff !important", "& *": { color: "#ffffff !important" }, "& .MuiTablePagination-selectIcon": { color: "#ffffff !important" } } },
          }
        : resolvedVariant === "preview"
          ? {
              enableGlobalFilter: false,
              enableSorting: false,
              enableColumnActions: false,
              muiTablePaperProps: { elevation: 0, sx: { borderRadius: 0 } },
              muiTableHeadCellProps: { sx: { backgroundColor: "#334155", color: "#ffffff", fontWeight: 700, whiteSpace: "nowrap" } },
              muiTableContainerProps: { sx: { overflow: "auto", "&::-webkit-scrollbar": { width: 10, height: 10 }, "&::-webkit-scrollbar-thumb": { backgroundColor: "#94a3b8", borderRadius: 5 } } },
            }
          : {};

  const stateOptions: Partial<MRT_TableOptions<TData>> =
    loading !== undefined || serverSide
      ? {
          state: {
            ...(loading !== undefined ? { isLoading: loading } : {}),
            ...(serverSide ? { pagination: serverSide.pagination, ...(serverSide.sorting ? { sorting: serverSide.sorting } : {}) } : {}),
            ...tableOptions.state,
          },
        }
      : {};

  const serverSideOptions: Partial<MRT_TableOptions<TData>> = serverSide ? {
    manualPagination: true,
    ...(serverSide.sorting ? { manualSorting: true } : {}),
    rowCount: serverSide.rowCount,
    onPaginationChange: serverSide.onPaginationChange,
    ...(serverSide.onSortingChange ? { onSortingChange: serverSide.onSortingChange } : {}),
  } : {};

  const table = useMaterialReactTable<TData>({
    positionActionsColumn: "first",
    positionGlobalFilter: "left",
    enableStickyHeader: true,
    enableSorting: true,
    enableColumnFilters: false,
    enableGlobalFilter: true,
    enableColumnActions: false,
    enableDensityToggle: false,
    enableFullScreenToggle: true,
    enableHiding: true,
    enableColumnOrdering: false,
    enableFilters: true,
    enableTopToolbar,
    enableBottomToolbar: enablePagination,
    autoResetPageIndex: false,
    initialState: {
      density: "compact",
      showGlobalFilter: true,
      pagination: { pageIndex: 0, pageSize: 10 },
    },
    muiSearchTextFieldProps: ({ table }) => ({
      placeholder: "search",
      variant: "outlined",
      size: "small",
      slotProps: {
        input: {
          startAdornment: ( <InputAdornment position="start"> <SearchIcon fontSize="small" /> </InputAdornment> ),
          endAdornment: table.getState().globalFilter ? (
            <InputAdornment position="end">
              <IconButton size="small" aria-label="Clear search" onClick={() => table.setGlobalFilter("")} edge="end">
                <CloseIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : undefined,
        },
      },
      sx: { width: "100%", maxWidth: 280, minWidth: 0, "& .MuiOutlinedInput-root": { height: 40, backgroundColor: "#ffffff" }, "& .MuiInputAdornment-root": { color: "#64748b" }, },
    }),
    muiTopToolbarProps: { sx: { minHeight: "56px", backgroundColor: "#ffffff", padding: { xs: "4px 8px", sm: "4px 16px" }, "& .MuiBox-root": { alignItems: "center", flexWrap: "wrap", minWidth: 0 }, "& .MuiCollapse-root": { minWidth: 0 }, },},
    muiTableContainerProps: { sx: { maxHeight, overflow: "auto" } },
    muiTablePaperProps: { elevation: 0, sx: { width: "100%", boxShadow: "none" } },
    muiTableBodyRowProps: { hover: true },
    muiTableHeadCellProps: { sx: { fontSize: "0.78rem", fontWeight: 700, color: "#ffffff", backgroundColor: "#111111", borderBottom: "none", "& .Mui-TableHeadCell-Content": { color: "#ffffff" }, "& .MuiTableSortLabel-root": { color: "#ffffff" }, "& .MuiTableSortLabel-icon": { color: "#ffffff !important" }, "& .MuiButtonBase-root": { color: "#ffffff" }, }, },
    muiTableBodyCellProps: { sx: { fontSize: "14px" } },
    muiBottomToolbarProps: {
      sx: {
        backgroundColor: "#eceff4",
        color: "#171717",
        minWidth: 0,
        "& .MuiTablePagination-root": { color: "#171717", maxWidth: "100%" },
        "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": { color: "#171717" },
        "& .MuiTablePagination-select": { color: "#171717" },
        "& .MuiTablePagination-selectIcon": { color: "#171717" },
        "& .MuiIconButton-root": { color: "#171717" },
        "& .Mui-disabled": { color: "rgba(23,23,23,0.35)" },
      },
    },
    muiPaginationProps: { rowsPerPageOptions: [5, 10, 20, 50], showRowsPerPage: true, shape: "rounded" },
    renderEmptyRowsFallback: () => (<Box sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>{emptyMessage}</Box>),
    ...variantOptions,
    ...serverSideOptions,
    ...tableOptions,
    ...stateOptions,
    columns,
    data,
    getRowId: getRowId ? (row) => getRowId(row) : undefined,
    enableRowActions: enableRowActions && !!renderRowActions,
    renderRowActions: renderRowActions ? ({ row }) => renderRowActions(row.original) : undefined,
    enablePagination,
  });
  return (
    <>
      {title && (
        <Box sx={combineSx({ display: "flex", justifyContent: "space-between", alignItems: "center", px: 2, py: 1.5, bgcolor: "#0f172a", color: "#fff", borderRadius: "4px 4px 0 0" }, headerSx)}>
          <Box>
            <Typography sx={combineSx({ fontWeight: 700 }, titleSx)}>{title}</Typography>
            {subtitle && <Typography sx={combineSx({ mt: 0.25, fontSize: "0.75rem", color: "inherit" }, subtitleSx)}>{subtitle}</Typography>}
          </Box>
          {countText !== undefined ? (
            <Typography variant="body2" sx={countSx}>{countText}</Typography>
          ) : recordCount !== undefined ? (
            <Typography variant="body2" sx={countSx}>{recordCount} {recordCount === 1 ? "record" : "records"}</Typography>
          ) : null}
        </Box>
      )}
      <MaterialReactTable table={table} />
    </>
  );
}

export default Table;