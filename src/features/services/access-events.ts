// UC-003: aviso de que la API ya no reconoce a la cuenta como administradora.
// Los servicios lo emiten con un 403 del panel y la sesión se cierra.
const listeners = new Set<() => void>();

export const accessEvents = {
    // Devuelve la función para dejar de escuchar.
    watch(listener: () => void): () => void {
        listeners.add(listener);
        return () => { listeners.delete(listener); };
    },
    forbidden(): void {
        listeners.forEach((listener) => listener());
    },
};
