// UC-001: datos del registro desde la web.

// Tipos de miembro de la API: 1 empleado, 2 estudiante.
export type MemberTypeId = 1 | 2;

// Paso 1.
export interface Credentials {
    userCode: string;
    email: string;
    password: string;
}

// Paso 3.
export interface Profile {
    firstname: string;
    surname: string;
    lastname: string;
    typeID: MemberTypeId;
}

// Lo que se envía a POST /auth/register.
export interface NewAccount {
    user: {
        userUUID: string;
        userCode: string;
        firstname: string;
        surname: string;
        lastname: string;
        email: string;
        createdAt: string;
    };
    password: string;
    typeID: MemberTypeId;
    verificationToken: string;
}
