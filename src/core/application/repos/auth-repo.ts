// Contrato para autenticarse; lo implementa features/services/auth-services.
export interface IAuthRepo {
    // Devuelve el token emitido por la API.
    login(input: string, password: string): Promise<string>;
}
