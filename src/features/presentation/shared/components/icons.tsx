// Iconos propios en SVG (equivalentes a los de la app) para no agregar dependencias.
import type { ReactNode } from "react";

// Base común de los iconos.
function Icon({ children }: { children: ReactNode }) {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {children}
        </svg>
    );
}

// Arroba, candado, ojo y ojo tachado.
export const AtIcon = () => (
    <Icon><circle cx="12" cy="12" r="4" /><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" /></Icon>
);

export const LockIcon = () => (
    <Icon><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></Icon>
);

export const EyeIcon = () => (
    <Icon><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Icon>
);

// UC-503: cámara y bote de basura para la imagen del grupo.
export const CameraIcon = () => (
    <Icon>
        <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
        <circle cx="12" cy="13.5" r="3.5" />
    </Icon>
);

export const TrashIcon = () => (
    <Icon><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icon>
);

// Abrir y cerrar el menú en pantallas angostas.
export const MenuIcon = () => (
    <Icon><path d="M4 6h16M4 12h16M4 18h16" /></Icon>
);

export const CloseIcon = () => (
    <Icon><path d="M6 6l12 12M18 6L6 18" /></Icon>
);

export const EyeOffIcon = () => (
    <Icon><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><path d="M3 3l18 18" /></Icon>
);
