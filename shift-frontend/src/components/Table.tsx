import { Box, Typography, InputAdornment, IconButton } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import { MaterialReactTable, useMaterialReactTable } from "material-react-table";
import type { MRT_ColumnDef, MRT_PaginationState, MRT_SortingState, MRT_TableOptions } from "material-react-table";
import type { ReactNode } from "react";

export interface ServerSideTableConfig<TData extends object> {
  rowCount: number;
  pagination: MRT_PaginationState;
  sorting?: MRT_SortingState;
  onPaginationChange: MRT_TableOptions<TData>["onPaginationChange"];
  onSortingChange?: MRT_TableOptions<TData>["onSortingChange"];
}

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
  serverSide?: ServerSideTableConfig<TData>;
}

function Table<TData extends object>({
  data,
  columns,
  loading,
  getRowId,
  renderRowActions,
  title,
  subtitle,
  recordCount,
  countText,
  emptyMessage = "No records found",
  enableRowActions = false,
  enablePagination = true,
  enableTopToolbar = true,
  maxHeight = "60vh",
  serverSide,
}: TableProps<TData>) {
  const stateOptions: Partial<MRT_TableOptions<TData>> =
    loading !== undefined || serverSide
      ? {
          state: {
            ...(loading !== undefined ? { isLoading: loading } : {}),
            ...(serverSide ? { pagination: serverSide.pagination, ...(serverSide.sorting ? { sorting: serverSide.sorting } : {}) } : {}),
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
    displayColumnDefOptions: { "mrt-row-actions": { header: "Action", size: 150, minSize: 150 } },
    muiSearchTextFieldProps: ({ table }) => ({
      placeholder: "search",
      variant: "outlined",
      size: "small",
      className: "shift-table-search-field",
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
    }),
    muiTopToolbarProps: { className: "shift-table-top-toolbar" },
    muiTablePaperProps: { elevation: 0, className: "shift-table-grid-wrapper" },
    muiTableContainerProps: { className: "shift-table-container", style: { maxHeight } },
    muiTableProps: { className: "shift-data-grid", stickyHeader: true },
    muiTableHeadCellProps: { className: "shift-table-head-cell" },
    muiTableBodyRowProps: { hover: true, className: "shift-table-body-row" },
    muiTableBodyCellProps: { className: "shift-table-body-cell" },
    muiBottomToolbarProps: { className: "shift-table-bottom-toolbar" },
    muiPaginationProps: { rowsPerPageOptions: [5, 10, 20, 50], showRowsPerPage: true, shape: "rounded" },
    renderEmptyRowsFallback: () => (<Box className="shift-table-empty">{emptyMessage}</Box>),
    ...serverSideOptions,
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
        <Box className="shift-table-header-bar">
          <Box>
            <Typography className="shift-table-header-title">{title}</Typography>
            {subtitle && <Typography className="shift-table-header-subtitle">{subtitle}</Typography>}
          </Box>
          {countText !== undefined ? (
            <Typography variant="body2">{countText}</Typography>
          ) : recordCount !== undefined ? (
            <Typography variant="body2">{recordCount} {recordCount === 1 ? "record" : "records"}</Typography>
          ) : null}
        </Box>
      )}
      <MaterialReactTable table={table} />
    </>
  );
}

export default Table;