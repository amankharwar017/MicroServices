import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Drawer as MuiDrawer, Box, Divider, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

interface DrawerProps {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
}

export default function Drawer({
    open,
    onClose,
    title,
    children,
    footer,
}: DrawerProps) {
    const drawerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) {
            const active = document.activeElement;
            if (active instanceof HTMLElement && drawerRef.current?.contains(active)) {
                active.blur();
            }
        }
    }, [open]);

    return (
        <MuiDrawer
            ref={drawerRef}
            anchor="right"
            open={open}
            onClose={onClose}
            transitionDuration={0}
            slotProps={{
                backdrop: { className: "app-drawer-backdrop" },
                paper: { className: "app-drawer-paper" },
            }}
        >
            <Box className="app-drawer-header">
                <Box sx={{ flex: 1 }}>{title}</Box>
                <IconButton
                    size="small"
                    onClick={onClose}
                    aria-label="Close"
                    sx={{ color: "#ffffff", ml: 1 }}
                >
                    <CloseIcon fontSize="small" />
                </IconButton>
            </Box>
            <Divider />
            <Box className="app-drawer-body">
                {children}
            </Box>
            {footer && (
                <>
                    <Divider />
                    <Box className="app-drawer-footer">
                        {footer}
                    </Box>
                </>
            )}
        </MuiDrawer>
    );
}