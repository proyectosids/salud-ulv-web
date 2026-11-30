// Consultar usuarios: mismos campos que GET /admin/users.
export interface UserRecord {
    // Matrícula.
    userCode: string;
    // Nombre, apellido paterno y apellido materno.
    firstname: string;
    surname: string;
    lastname: string;
    // "male", "female" o null si no lo ha ingresado.
    gender: string | null;
    /** AAAA-MM-DD */
    dateOfBirth: string | null;
    age: number | null;
    // "Student" o "Employee".
    memberType: string | null;
    // Grupo ULV al que pertenece (null = ninguno).
    groupID: number | null;
    groupName: string | null;
    // Fecha y hora en que creó su cuenta.
    registeredAt: string | null;
}
