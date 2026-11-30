// Paginación de los listados. Antes cada pantalla repetía este cálculo.
export const PAGE_SIZE = 10;

// La página pedida (sin pasarse del final), cuántas hay y sus filas.
export function paginate<T>(items: T[], page: number, size = PAGE_SIZE) {
    const pages = Math.max(1, Math.ceil(items.length / size));
    const current = Math.min(page, pages);
    return { pages, current, rows: items.slice((current - 1) * size, current * size) };
}
