// UC-001: motivos por los que no avanza el registro.
export type RegisterErrorReason =
    | "invalid"   // un dato no es válido o es demasiado largo
    | "exists"    // ya hay una cuenta con la matrícula o el correo
    | "code"      // código incorrecto o vencido
    | "expired"   // la verificación del correo venció
    | "network"
    | "server";

// `reason` dice la causa, `message` se muestra y `field` señala el dato a corregir.
export class RegisterError extends Error {
    readonly reason: RegisterErrorReason;
    readonly field: string | undefined;

    constructor(reason: RegisterErrorReason, message: string, field?: string) {
        super(message);
        this.name = "RegisterError";
        this.reason = reason;
        this.field = field;
    }
}
