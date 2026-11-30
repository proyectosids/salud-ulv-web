// Mensaje para un 429: la API dice cuántos segundos hay que esperar.
export async function retryMessage(response: Response, what: string): Promise<string> {
    const body = (await response.json().catch(() => null)) as { retryAfter?: unknown } | null;
    const minutes = typeof body?.retryAfter === "number" ? Math.ceil(body.retryAfter / 60) : 0;
    const when = minutes > 90
        ? "en unas horas"
        : minutes > 0 ? `en ${minutes} ${minutes === 1 ? "minuto" : "minutos"}` : "más tarde";

    return `${what} Intenta de nuevo ${when}.`;
}
