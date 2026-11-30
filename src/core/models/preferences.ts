// Perfil: preferencias del panel que se guardan en el navegador.

// Claro, oscuro o el que tenga el dispositivo.
export type ThemeMode = "system" | "light" | "dark";

// Las mismas paletas de la app (color_palettes.dart); sus colores están en palettes.css.
export const PALETTES = [
    { id: "original", label: "Original" },
    { id: "logo", label: "Logo ULV" },
    { id: "cyan", label: "Cian" },
    { id: "green", label: "Verde" },
    { id: "yellow", label: "Amarillo" },
    { id: "violet", label: "Violeta" },
    { id: "orange", label: "Naranja" },
    { id: "pink", label: "Rosa" },
] as const;

export type PaletteId = (typeof PALETTES)[number]["id"];

export interface Appearance {
    mode: ThemeMode;
    palette: PaletteId;
}

export const DEFAULT_APPEARANCE: Appearance = { mode: "system", palette: "original" };

// Minutos sin actividad para cerrar la sesión; 0 es "sin cierre por inactividad".
export const IDLE_OPTIONS = [5, 15, 30, 60, 120, 0] as const;

export type IdleMinutes = (typeof IDLE_OPTIONS)[number];

export const DEFAULT_IDLE_MINUTES: IdleMinutes = 5;
