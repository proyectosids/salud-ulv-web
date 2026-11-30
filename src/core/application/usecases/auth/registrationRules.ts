// UC-001: validaciones del registro, iguales a las de la app y la API.
import type { Credentials, Profile } from "../../../models/registration";

// Medidas máximas que acepta POST /auth/register.
export const FIELD_LIMITS = {
    userCode: 10,
    email: 254,
    password: 128,
    firstname: 50,
    surname: 80,
    lastname: 80,
} as const;

// El código que llega al correo.
export const CODE_LENGTH = 4;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Requisitos de la contraseña, para mostrarlos mientras se escribe.
export const passwordRequirements = (password: string) => [
    { label: "Al menos 8 caracteres", met: password.length >= 8 },
    { label: "Una mayúscula", met: /[A-Z]/.test(password) },
    { label: "Un número", met: /[0-9]/.test(password) },
];

// Se quitan los espacios de las orillas, como en la app y en el inicio de sesión.
export const cleanCredentials = ({ userCode, email, password }: Credentials): Credentials => ({
    userCode: userCode.trim(),
    email: email.trim(),
    password: password.trim(),
});

export const cleanProfile = ({ firstname, surname, lastname, typeID }: Profile): Profile => ({
    firstname: firstname.trim(),
    surname: surname.trim(),
    lastname: lastname.trim(),
    typeID,
});

// Devuelven el primer problema encontrado, o null si todo está bien.
export function credentialsProblem(credentials: Credentials): string | null {
    const { userCode, email, password } = cleanCredentials(credentials);

    if (userCode === "") return "Ingresa tu matrícula o código ULV.";
    if (email === "") return "Ingresa un correo electrónico.";
    if (!EMAIL_PATTERN.test(email)) return "El correo no es válido. Revísalo.";
    if (password === "") return "Ingresa una contraseña.";

    const missing = passwordRequirements(password).filter((requirement) => !requirement.met);
    if (missing.length > 0) {
        return `A la contraseña le falta: ${missing.map((r) => r.label.toLowerCase()).join(", ")}.`;
    }
    return null;
}

export function profileProblem(profile: Profile): string | null {
    const { firstname, surname, lastname } = cleanProfile(profile);

    if (firstname === "") return "Por favor ingresa tu nombre.";
    if (surname === "") return "Por favor ingresa tu apellido paterno.";
    if (lastname === "") return "Por favor ingresa tu apellido materno.";
    return null;
}
