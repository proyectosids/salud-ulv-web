import type { Group } from "../../models/group";
import type { UserData } from "../../models/user-data";
import type { UserRecord } from "../../models/user-record";

// Contrato de consultas del panel; lo implementa features/services/user-services.
export interface IUserRepo {
    // Todas las cuentas.
    listAll(): Promise<UserRecord[]>;
    // Árbol completo de grupos.
    listGroups(): Promise<Group[]>;
    // UC-202: datos de una sola persona.
    getData(userCode: string): Promise<UserData>;
    // UC-003: dar o quitar el rol de administrador.
    setAdmin(userCode: string, admin: boolean): Promise<void>;
}
