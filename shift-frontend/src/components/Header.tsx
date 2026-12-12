import { AppBar, Toolbar, Typography, Box, IconButton, Menu, Divider, Button } from "@mui/material";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import LogoutIcon from "@mui/icons-material/Logout";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PersonIcon from "@mui/icons-material/Person";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import Notification from "../app/activity/notification";
import MenuIcon from "@mui/icons-material/Menu";

type HeaderProps = {
    username: string;
    role: string;
    anchorEl: HTMLElement | null;
    onProfileClick: (event: React.MouseEvent<HTMLElement>) => void;
    onProfileClose: () => void;
    onLogout: () => void;
    onMenuClick: () => void;
};

function Header({ username, role, anchorEl, onProfileClick, onProfileClose, onLogout, onMenuClick }: HeaderProps) {
    const open = Boolean(anchorEl);

    return (
        <AppBar position="fixed" elevation={0} className="dashboard-header">
            <Toolbar className="dashboard-header-toolbar">
                <IconButton onClick={onMenuClick} aria-label="Open menu" className="header-menu-btn">
                    <MenuIcon />
                </IconButton>
                <Box component="img" src="/dreamsol-logo.jpg" alt="DreamSol TeleSolutions" className="header-logo" />
                <Box className="header-actions">
                    <Notification />
                    <IconButton color="inherit" aria-label="User profile" onClick={onProfileClick}>
                        <AccountCircleIcon />
                    </IconButton>
                    <Menu
                        anchorEl={anchorEl}
                        open={open}
                        onClose={onProfileClose}
                        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                        transformOrigin={{ vertical: "top", horizontal: "right" }}
                        slotProps={{ paper: { className: "profile-menu-paper" } }}
                    >
                        <Box className="profile-menu-header">
                            <IconButton aria-label="Back" onClick={onProfileClose} size="small" className="profile-back-btn">
                                <ArrowBackIcon />
                            </IconButton>
                            <Typography variant="h6" className="profile-title">
                                My Profile
                            </Typography>
                        </Box>
                        <Box className="profile-avatar-section">
                            <Box className="profile-avatar-circle">
                                <AccountCircleIcon className="profile-avatar-icon" />
                            </Box>
                            <Typography variant="h6" className="profile-username">
                                {username || "User"}
                            </Typography>
                            <Box className="profile-role-badge">
                                {role}
                            </Box>
                        </Box>
                        <Divider className="profile-divider" />
                        <Box className="profile-info-row">
                            <PersonIcon className="profile-info-icon" />
                            <Box>
                                <Typography variant="caption" color="text.secondary">Username</Typography>
                                <Typography variant="body2" className="profile-info-value">{username || "User"}</Typography>
                            </Box>
                        </Box>
                        <Box className="profile-info-row">
                            <ShieldOutlinedIcon className="profile-info-icon" />
                            <Box>
                                <Typography variant="caption" color="text.secondary">Role</Typography>
                                <Typography variant="body2" className="profile-info-value">{role}</Typography>
                            </Box>
                        </Box>
                        <Button
                            fullWidth
                            variant="contained"
                            startIcon={<LogoutIcon />}
                            onClick={onLogout}
                            className="profile-logout-btn"
                        >
                            Logout
                        </Button>
                    </Menu>
                </Box>
            </Toolbar>
        </AppBar>
    );
}

export default Header;