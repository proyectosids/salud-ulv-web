// Consultar actividades físicas: mismos campos que GET /admin/activities/:type.
import type { UserRecord } from "./user-record";

export type ActivityType = "walk" | "running" | "cycling";

// UC-202: los tres tipos, para recorrerlos.
export const ACTIVITY_TYPES: ActivityType[] = ["walk", "running", "cycling"];

// Cada registro es una actividad, con los datos de quien la hizo.
export interface ActivityRecord extends UserRecord {
    // Aquí es la fecha de la actividad: ISO 8601 con la hora local del teléfono.
    registeredAt: string;
    // Duración en milisegundos.
    durationMs: number;
    caloriesBurned: number;
    // Metros.
    distance: number;
    // min/km
    avgPace: number;
    // Metros.
    elevationGain: number;
    // pasos/min
    avgCadence: number;
    heartRate: number | null;
    // Solo caminata.
    steps?: number;
    avgSteps?: number;
    recordingMode?: "manual" | "automatic";
    // Running y ciclismo: máxima y promedio, en m/s.
    speed?: number;
    avgSpeed?: number;
    // Solo ciclismo: m/km.
    avgElevationGain?: number;
}
