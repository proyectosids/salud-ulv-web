// UC-002: mismos campos que IUser en la API (src/core/models/user.ts), tal como viajan en el token.
export interface User {
    userUUID: string;
    userCode: string;
    firstname: string;
    surname: string;
    lastname: string;
    email: string;
    createdAt: string;
}
