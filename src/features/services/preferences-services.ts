import type { IPreferencesRepo } from "../../core/application/repos/preferences-repo";
import {
    DEFAULT_APPEARANCE, DEFAULT_IDLE_MINUTES, IDLE_OPTIONS, PALETTES,
    type Appearance, type IdleMinutes,
} from "../../core/models/preferences";

// Perfil: preferencias en localStorage. No incluyen datos de salud ni de contacto.
const APPEARANCE_KEY = "salud_ulv.appearance";
const IDLE_KEY = "salud_ulv.idle.";

// Si el navegador no deja leer o guardar, se usan los valores por defecto.
const read = (key: string): string | null => {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
};

const write = (key: string, value: string): void => {
    try {
        localStorage.setItem(key, value);
    } catch {
        // La preferencia solo dura mientras la página esté abierta.
    }
};

export class PreferencesRepo implements IPreferencesRepo {

    readAppearance(): Appearance {
        let saved: Partial<Appearance> | null = null;
        try {
            saved = JSON.parse(read(APPEARANCE_KEY) ?? "null") as Partial<Appearance> | null;
        } catch {
            // Dañado: se ignora.
        }
        const mode = saved?.mode === "light" || saved?.mode === "dark" ? saved.mode : DEFAULT_APPEARANCE.mode;
        const palette = PALETTES.find((item) => item.id === saved?.palette)?.id ?? DEFAULT_APPEARANCE.palette;

        return { mode, palette };
    }

    writeAppearance(appearance: Appearance): void {
        write(APPEARANCE_KEY, JSON.stringify(appearance));
    }

    readIdleMinutes(userUUID: string): IdleMinutes {
        const saved = read(IDLE_KEY + userUUID);
        // Solo se aceptan las opciones conocidas.
        return IDLE_OPTIONS.find((minutes) => String(minutes) === saved) ?? DEFAULT_IDLE_MINUTES;
    }

    writeIdleMinutes(userUUID: string, minutes: IdleMinutes): void {
        write(IDLE_KEY + userUUID, String(minutes));
    }
}
