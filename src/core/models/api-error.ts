// Fallos de una consulta protegida.
// UC-202: "not-found" cuando lo consultado ya no existe.
export type ApiErrorReason = "unauthorized" | "forbidden" | "not-found" | "network" | "server";

// Error de consulta: "unauthorized" hace que se vuelva al login.
export class ApiError extends Error {
    readonly reason: ApiErrorReason;

    constructor(reason: ApiErrorReason, message: string) {
        super(message);
        this.name = "ApiError";
        this.reason = reason;
    }
}
