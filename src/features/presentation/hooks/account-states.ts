// Perfil: estado del cambio de contraseña y de la eliminación de la cuenta.
import { useCallback, useEffect, useState } from "react";
import type { IChangePassword, IDeleteAccount } from "../../../core/application/repos/usecases/account-usecases";
import type { ISendCode, IVerifyCode } from "../../../core/application/repos/usecases/auth-usecases";
import { AccountError } from "../../../core/models/account-error";
import { RegisterError } from "../../../core/models/register-error";

// Espera entre un envío de código y el siguiente.
const RESEND_WAIT_SECONDS = 30;

// El envío y la revisión del código son los mismos del registro.
const messageOf = (error: unknown) =>
    error instanceof AccountError || error instanceof RegisterError ? error.message : "Error inesperado.";

export interface ChangePasswordUseCases {
    sendCode: ISendCode;
    verifyCode: IVerifyCode;
    changePassword: IChangePassword;
}

export type ChangePasswordStep = "send" | "code" | "password" | "done";

// Los casos de uso deben ser estables (creados fuera del componente).
export const useChangePassword = (usecases: ChangePasswordUseCases, email: string) => {
    const [step, setStep] = useState<ChangePasswordStep>("send");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [wait, setWait] = useState(0);
    const [verificationToken, setVerificationToken] = useState("");

    // Cuenta regresiva para poder reenviar.
    useEffect(() => {
        if (wait <= 0) return;
        const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [wait]);

    const run = useCallback(async (action: () => Promise<void>) => {
        setLoading(true);
        setError(null);
        try {
            await action();
        } catch (error) {
            setError(messageOf(error));
            // La verificación venció: se regresa al código y se puede pedir otro.
            if (error instanceof AccountError && error.reason === "expired") {
                setWait(0);
                setStep("code");
            }
        } finally {
            setLoading(false);
        }
    }, []);

    // Paso 1 (y reenviar): manda el código al correo de la sesión.
    const sendCode = () => run(async () => {
        await usecases.sendCode.execute(email);
        setWait(RESEND_WAIT_SECONDS);
        setStep("code");
    });

    // Paso 2.
    const submitCode = (code: string) => run(async () => {
        setVerificationToken(await usecases.verifyCode.execute(email, code));
        setStep("password");
    });

    // Paso 3.
    const submitPassword = (password: string, confirmation: string) => run(async () => {
        await usecases.changePassword.execute(email, password, confirmation, verificationToken);
        setStep("done");
    });

    return { step, loading, error, wait, sendCode, submitCode, submitPassword };
};

export const useDeleteAccount = (usecase: IDeleteAccount, onDeleted: () => void) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const remove = async (email: string, confirmation: string) => {
        setLoading(true);
        setError(null);
        try {
            await usecase.execute(email, confirmation);
            onDeleted();
        } catch (error) {
            // Sin sesión válida se vuelve al inicio de sesión.
            if (error instanceof AccountError && error.reason === "unauthorized") return onDeleted();
            setError(messageOf(error));
        } finally {
            setLoading(false);
        }
    };

    return { loading, error, remove };
};
