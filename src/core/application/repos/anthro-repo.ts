import type { Anthropometric } from "../../models/anthropometric";

// UC-301: las consultas ya no devuelven null; un fallo lanza ApiError.
// Se usa `string` en lugar de `String`.
export interface IAnthroRepo {
    listAll(): Promise<Anthropometric[]>;
    getAllByUserCode(userCode: string): Promise<Anthropometric[]>;
    getAllByCodeAndField(userCode: string, field: string): Promise<Anthropometric[] | null>;
}
