// Perfil: cambiar la contraseña con la constancia del código enviado al correo.
export interface IChangePassword {
    execute(email: string, password: string, confirmation: string, verificationToken: string): Promise<void>;
}

// Perfil: eliminar la propia cuenta, escribiendo el correo para confirmar.
export interface IDeleteAccount {
    execute(email: string, confirmation: string): Promise<void>;
}
