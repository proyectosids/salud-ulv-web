import "./components.css";

interface PaginationProps {
    page: number;
    pages: number;
    onChange: (page: number) => void;
}

// Anterior y siguiente; se deshabilitan en los extremos.
export function Pagination({ page, pages, onChange }: PaginationProps) {
    return (
        <nav className="pagination" aria-label="Paginación">
            <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Página anterior">
                &lt;
            </button>
            <span>Página {page} de {pages}</span>
            <button type="button" onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Página siguiente">
                &gt;
            </button>
        </nav>
    );
}
