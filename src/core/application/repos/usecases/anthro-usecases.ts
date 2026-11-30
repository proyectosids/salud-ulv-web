import type { Anthropometric } from "../../../models/anthropometric";

// UC-301: un fallo lanza ApiError en lugar de devolver null.
export interface IListAllAnthropometrics {
    execute(): Promise<Anthropometric[]>;
}

export interface IListAnthroByUserCode {
    execute(userCode: string): Promise<Anthropometric[] | null>
}
