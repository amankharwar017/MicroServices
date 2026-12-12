import { Box, Card, CardContent, Grid, Typography } from "@mui/material";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import NightlightIcon from "@mui/icons-material/Nightlight";

export type TileType = "total" | "active" | "inactive" | "night";

export type DashboardStatTilesProps = {
    total: number;
    active: number;
    inactive: number;
    night?: number;
    activeStatusFilter?: boolean;
    selectedTile?: TileType;
    onTileClick?: (type: TileType) => void;
    variant?: "dashboard" | "summary";
};

export default function DashboardStatTiles({
    total, active, inactive, night, activeStatusFilter, selectedTile, onTileClick, variant = "dashboard",
}: DashboardStatTilesProps) {
    const tiles = [
        { type: "total" as const, title: "Total Shifts", value: total, icon: <AccessTimeIcon />, className: "summary-total" },
        { type: "active" as const, title: "Active Shifts", value: active, icon: <CheckCircleIcon />, className: "summary-active" },
        { type: "inactive" as const, title: "Inactive Shifts", value: inactive, icon: <CancelIcon />, className: "summary-inactive" },
        { type: "night" as const, title: "Night Shifts", value: night !== undefined ? night : (total ? `${((active / total) * 100).toFixed(1)}%` : "0%"), icon: <NightlightIcon />, className: "summary-night" },
    ];
    const cursorClass = onTileClick ? "summary-card--clickable" : "summary-card--static";

    if (variant === "summary") {
        return (
            <Grid container spacing={1} className="summary-grid">
                {tiles.map((tile) => (
                    <Grid size={{ xs: 12, sm: 6, md: 6 }} key={tile.title}>
                        <Card elevation={0} className={`summary-card ${tile.className} ${cursorClass}`} onClick={() => onTileClick?.(tile.type)}>
                            <CardContent>
                                <Box className="summary-card-content">
                                    <Box>
                                        <Typography variant="body2" className="summary-card-title">{tile.title}</Typography>
                                        <Typography variant="h4" className="summary-card-value">{tile.value}</Typography>
                                    </Box>
                                    <Box className="summary-card-icon">{tile.icon}</Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>
        );
    }

    return (
        <Box className="dashboard-tiles-grid">
            {tiles.map((tile) => {
                const isSelected = selectedTile ? tile.type === selectedTile : (tile.type === "active" && activeStatusFilter === true);
                return (
                    <Card
                        key={tile.title}
                        elevation={0}
                        className={`summary-card ${tile.className} ${cursorClass} ${isSelected ? "summary-card--selected" : ""}`}
                        onClick={() => onTileClick?.(tile.type)}
                    >
                        <CardContent className="summary-card-content-dashboard">
                            <Box className="summary-card-content">
                                <Box>
                                    <Typography variant="body2" className="summary-card-title">{tile.title}</Typography>
                                    <Typography variant="h4" className="summary-card-value">{tile.value}</Typography>
                                </Box>
                                <Box className="summary-card-icon summary-card-icon--dashboard">
                                    {tile.icon}
                                </Box>
                            </Box>
                        </CardContent>
                    </Card>
                );
            })}
        </Box>
    );
}
