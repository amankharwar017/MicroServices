import { Drawer, List, ListItemButton, ListItemIcon, ListItemText, IconButton, Box } from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import WidgetsIcon from "@mui/icons-material/Widgets";
import QuizIcon from "@mui/icons-material/Quiz";
import RateReviewIcon from "@mui/icons-material/RateReview";
import CloseIcon from "@mui/icons-material/Close";

type PageType = "master" | "dashboard" | "feedback-management" | "feedback-activity";

type SidebarProps = {
    activePage: PageType;
    onPageChange: (page: PageType) => void;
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

                <ListItemButton
                    selected={activePage === "feedback-management"}
                    className="sidebar-dashboard-button"
                    onClick={() => {
                        onPageChange("feedback-management");
                        onClose();
                    }}
                >
                    <ListItemIcon className="sidebar-icon">
                        <QuizIcon />
                    </ListItemIcon>
                    <ListItemText primary="Feedback Management" className="sidebar-text" />
                </ListItemButton>

                <ListItemButton
                    selected={activePage === "feedback-activity"}
                    className="sidebar-dashboard-button"
                    onClick={() => {
                        onPageChange("feedback-activity");
                        onClose();
                    }}
                >
                    <ListItemIcon className="sidebar-icon">
                        <RateReviewIcon />
                    </ListItemIcon>
                    <ListItemText primary="Feedback Activity" className="sidebar-text" />
                </ListItemButton>
            </List>
        </Drawer>
    );
}

export default Sidebar;