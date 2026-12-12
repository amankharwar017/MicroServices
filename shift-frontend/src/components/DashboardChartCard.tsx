import { useState } from "react";
import type { ReactNode } from "react";
import { Box, Button, Paper, Typography } from "@mui/material";
import type { MRT_ColumnDef } from "material-react-table";
import type { TableBreakdownRow } from "../types/chartTypes";
import Table from "./Table";

type TableColumn = {
    key: string;
    label: string;
    isCount?: boolean;
};

type DashboardChartCardProps = {
    title: string;
    subtitle?: string;
    children: ReactNode;
    tableColumns?: TableColumn[];
    tableData?: TableBreakdownRow[];
    onCountClick?: (row: TableBreakdownRow, fieldKey: string) => void;
};

export default function DashboardChartCard({ title, subtitle, children, tableColumns = [], tableData = [], onCountClick}: DashboardChartCardProps) {
    const [showTable, setShowTable] = useState(false);
    const columns: MRT_ColumnDef<TableBreakdownRow>[] = tableColumns.map(column => ({
        accessorKey: column.key,
        header: column.label,
        Cell: ({ row }) => {
            const value = row.original[column.key];
            const numericValue = Number(value ?? 0);
            const clickable = Boolean(column.isCount && onCountClick && numericValue > 0);
            if (clickable) {
                return (
                    <Button size="small" onClick={() => onCountClick?.(row.original, column.key)} className="chart-card-count-btn">
                        {String(value ?? 0)}
                    </Button>
                );
            }
            return String(value ?? "-");
        }
    }));

    return (
        <Paper elevation={0} className="chart-card">
            <Box className="chart-card-header">
                <Box className="chart-card-title-wrap">
                    <Typography variant="subtitle1" className="chart-card-title">
                        {title}
                    </Typography>
                    {subtitle ? (<Typography variant="caption" className="chart-card-subtitle">{subtitle}</Typography>) : null}
                </Box>
                {tableColumns.length > 0 ? (
                    <Button size="small" variant="text" onClick={() => setShowTable(value => !value)} className="chart-card-toggle-btn">
                        {showTable ? "Hide Table" : "View Table"}
                    </Button>
                ) : null}
            </Box>
            {showTable && tableColumns.length > 0 ? (
                <Box className="chart-card-table-wrap">
                    <Table
                        data={tableData}
                        columns={columns}
                        enablePagination={true}
                        maxHeight={300}
                        emptyMessage="No data available"
                    />
                </Box>
            ) : (
                <Box className="chart-card-body">{children}</Box>
            )}
        </Paper>
    );
}