// Perfil: aplica el tema y la paleta poniendo dos atributos en <html>.
// theme.css y palettes.css definen los colores según esos atributos.
import type { Appearance } from "../../core/models/preferences";
import { PreferencesRepo } from "./preferences-services";

const preferences = new PreferencesRepo();
const darkDevice = window.matchMedia("(prefers-color-scheme: dark)");
let current: Appearance = preferences.readAppearance();

const apply = () => {
    const root = document.documentElement;
    const dark = current.mode === "dark" || (current.mode === "system" && darkDevice.matches);
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.palette = current.palette;
};

export const theme = {
    // Se llama una vez al abrir la página; con "sistema" sigue los cambios del dispositivo.
    start(): void {
        apply();
        darkDevice.addEventListener("change", apply);
    },
    current(): Appearance {
        return current;
    },
    change(appearance: Appearance): void {
        current = appearance;
        preferences.writeAppearance(appearance);
        apply();
    },
};
