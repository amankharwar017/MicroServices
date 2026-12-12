import { Drawer, List, ListItemButton, ListItemIcon, ListItemText, IconButton, Box } from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import WidgetsIcon from "@mui/icons-material/Widgets";
import CloseIcon from "@mui/icons-material/Close";

type SidebarProps = {
    activePage: "master" | "dashboard";
    onPageChange: (page: "master" | "dashboard") => void;
    open: boolean;
    onClose: () => void;
};

function Sidebar({ activePage, onPageChange, open, onClose }: SidebarProps) {
    return (
        <Drawer
            anchor="left"
            variant="persistent"
            open={open}
            onClose={onClose}
            className="sidebar-drawer"
        >
            <Box className="sidebar-close-row">
                <IconButton onClick={onClose} className="sidebar-close-btn">
                    <CloseIcon />
                </IconButton>
            </Box>

            <List className="sidebar-list">
                <ListItemButton
                    selected={activePage === "dashboard"}
                    className="sidebar-dashboard-button"
                    onClick={() => {
                        onPageChange("dashboard");
                        onClose();
                    }}
                >
                    <ListItemIcon className="sidebar-icon">
                        <DashboardIcon />
                    </ListItemIcon>
                    <ListItemText primary="Dashboard" className="sidebar-text" />
                </ListItemButton>

                <ListItemButton
                    selected={activePage === "master"}
                    className="sidebar-dashboard-button"
                    onClick={() => {
                        onPageChange("master");
                        onClose();
                    }}
                >
                    <ListItemIcon className="sidebar-icon">
                        <WidgetsIcon />
                    </ListItemIcon>
                    <ListItemText primary="Master" className="sidebar-text" />
                </ListItemButton>
            </List>
        </Drawer>
    );
}

export default Sidebar;