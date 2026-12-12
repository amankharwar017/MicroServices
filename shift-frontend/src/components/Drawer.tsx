import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Drawer as MuiDrawer, Box, Divider } from "@mui/material";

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
                {title}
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