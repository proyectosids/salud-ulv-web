// Perfil: contrato de la propia cuenta; lo implementa features/services/account-services.
export interface IAccountRepo {
    changePassword(email: string, newPassword: string, verificationToken: string): Promise<void>;
    deleteAccount(email: string): Promise<void>;
}
