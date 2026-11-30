// Textos en español de los valores que guarda la API.
import type { UserRecord } from "../../../models/user-record";

// Texto para lo que la persona no ha ingresado.
export const NO_DATA = "Sin dato";

// Traducción de los valores de la base.
export const GENDER_LABELS: Record<string, string> = { male: "Masculino", female: "Femenino" };
export const MEMBER_TYPE_LABELS: Record<string, string> = { Student: "Estudiante", Employee: "Empleado" };

// Género y tipo de miembro de un usuario, listos para mostrar.
export const genderLabel = (user: UserRecord) => GENDER_LABELS[user.gender ?? ""] ?? NO_DATA;
export const memberTypeLabel = (user: UserRecord) => MEMBER_TYPE_LABELS[user.memberType ?? ""] ?? NO_DATA;

// Une nombre y apellidos, omitiendo los vacíos.
export const fullName = (user: UserRecord) =>
    [user.firstname, user.surname, user.lastname].filter(Boolean).join(" ");

// UC-601: las fechas se formatean aquí para que la tabla y el archivo exportado coincidan.
// "AAAA-MM-DD" se formatea sin pasar por Date para no mover el día por la zona horaria.
export const formatDay = (value: string | null) => (value ? value.split("-").reverse().join("/") : NO_DATA);

// Fecha y hora de la API mostrada como día local.
export const formatInstant = (value: string | null) =>
    value
        ? new Date(value).toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" })
        : NO_DATA;
