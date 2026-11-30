import type { Group } from "../../../models/group";
import type { UserData } from "../../../models/user-data";
import type { UserRecord } from "../../../models/user-record";

// Consultar todos los usuarios.
export interface IListAllUsers {
    execute(): Promise<UserRecord[]>;
}

// Consultar el árbol de grupos.
export interface IListGroups {
    execute(): Promise<Group[]>;
}

// UC-202: consultar los datos de una persona.
export interface IGetUserData {
    execute(userCode: string): Promise<UserData>;
}

// UC-003: dar o quitar el rol de administrador.
export interface ISetAdmin {
    execute(userCode: string, admin: boolean): Promise<void>;
}
