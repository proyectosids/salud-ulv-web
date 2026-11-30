// UC-001: estado del registro (paso actual, carga, error y espera para reenviar).
import { useCallback, useEffect, useRef, useState } from "react";
import type { ICheckAccount, IRegisterAccount, ISendCode, IVerifyCode } from "../../../core/application/repos/usecases/auth-usecases";
import { RegisterError } from "../../../core/models/register-error";
import type { Credentials, Profile } from "../../../core/models/registration";

// Espera entre un envío de código y el siguiente.
const RESEND_WAIT_SECONDS = 30;

// Casos de uso que necesita el hook.
export interface RegisterUseCases {
    checkAccount: ICheckAccount;
    sendCode: ISendCode;
    verifyCode: IVerifyCode;
    register: IRegisterAccount;
}

export type RegisterStep = "credentials" | "code" | "profile" | "done";

// Los casos de uso deben ser estables (creados fuera del componente).
export const useRegister = (usecases: RegisterUseCases) => {
    const [step, setStep] = useState<RegisterStep>("credentials");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // La cuenta ya existe: se ofrece ir al inicio de sesión.
    const [exists, setExists] = useState(false);
    const [wait, setWait] = useState(0);
    // Último correo al que se envió código y constancia de verificación.
    const sentTo = useRef("");
    const verificationToken = useRef("");

    // Cuenta regresiva para poder reenviar.
    useEffect(() => {
        if (wait <= 0) return;
        const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [wait]);

    // Ejecuta una acción mostrando la carga y el error que resulte.
    const run = useCallback(async (action: () => Promise<void>) => {
        setLoading(true);
        setError(null);
        setExists(false);
        try {
            await action();
        } catch (error) {
            if (!(error instanceof RegisterError)) return setError("Error inesperado.");

            setError(error.message);
            setExists(error.reason === "exists");
            // La verificación venció: se regresa al código y se puede pedir otro.
            if (error.reason === "expired") {
                setWait(0);
                setStep("code");
            }
            // El dato que no cabe está en el primer paso.
            if (error.field === "userCode" || error.field === "email") setStep("credentials");
        } finally {
            setLoading(false);
        }
    }, []);

    const send = useCallback(async (email: string) => {
        await usecases.sendCode.execute(email);
        sentTo.current = email.trim();
        setWait(RESEND_WAIT_SECONDS);
    }, [usecases]);

    // Paso 1: revisa los datos y envía el código.
    const submitCredentials = (credentials: Credentials) => run(async () => {
        await usecases.checkAccount.execute(credentials);
        // Si se regresó y el correo es el mismo, no se envía otro tan pronto.
        if (wait === 0 || sentTo.current !== credentials.email.trim()) await send(credentials.email);
        setStep("code");
    });

    const resend = (email: string) => run(() => send(email));

    // Paso 2: verifica el código.
    const submitCode = (email: string, code: string) => run(async () => {
        verificationToken.current = await usecases.verifyCode.execute(email, code);
        setStep("profile");
    });

    // Paso 3: crea la cuenta.
    const submitProfile = (credentials: Credentials, profile: Profile) => run(async () => {
        await usecases.register.execute(credentials, profile, verificationToken.current);
        setStep("done");
    });

    // Regresar a corregir la matrícula o el correo.
    const backToCredentials = () => {
        setError(null);
        setExists(false);
        setStep("credentials");
    };

    return { step, loading, error, exists, wait, submitCredentials, resend, submitCode, submitProfile, backToCredentials };
};
