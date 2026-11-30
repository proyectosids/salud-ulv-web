// UC-301: mismos campos que GET /admin/anthropometrics. Se agregaron los datos
// del dueño del registro (nombre, género, edad, grupo). Extiende UserRecord para
// reutilizar la búsqueda y los filtros de usuarios; aquí `registeredAt` es la
// fecha del registro antropométrico, no la de la cuenta.
import type { UserRecord } from "./user-record";

export interface Anthropometric extends UserRecord {
    anthropometricID: string;
    height: number;
    weight: number;
    smm: number;
    fatMass: number;
    bodyFatPercentage: number;
    bmi: number;
    whr: number;
    /** ISO 8601 */
    registeredAt: string;
}
