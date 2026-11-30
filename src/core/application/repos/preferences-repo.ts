import type { Appearance, IdleMinutes } from "../../models/preferences";

// Perfil: dónde se guardan las preferencias; lo implementa features/services/preferences-services.
export interface IPreferencesRepo {
    readAppearance(): Appearance;
    writeAppearance(appearance: Appearance): void;
    // El tiempo de inactividad es de cada cuenta, no del navegador.
    readIdleMinutes(userUUID: string): IdleMinutes;
    writeIdleMinutes(userUUID: string, minutes: IdleMinutes): void;
}
