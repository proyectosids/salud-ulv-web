// Tarjeta de un listado: título y paginación, orden, y la tabla o el aviso de
// que no hay resultados. Antes se repetía en cada listado.
import type { ReactNode } from "react";
import { Card } from "./card";
import { Pagination } from "./pagination";
import "./layout.css";

interface ListCardProps {
    title: string;
    page: number;
    pages: number;
    onPage: (page: number) => void;
    // Selectores de orden y filtros del listado.
    controls?: ReactNode;
    // Con texto, se muestra en lugar de la tabla.
    empty?: string | false;
    // Conteo bajo la tabla.
    footer?: ReactNode;
    children: ReactNode;
}

export function ListCard({ title, page, pages, onPage, controls, empty, footer, children }: ListCardProps) {
    return (
        <Card>
            <div className="list-header">
                <h2>{title}</h2>
                <Pagination page={page} pages={pages} onChange={onPage} />
            </div>
            {controls && <div className="list-sort">{controls}</div>}

            {empty ? <p role="status">{empty}</p> : (
                <>
                    {children}
                    {footer && <p className="list-count">{footer}</p>}
                </>
            )}
        </Card>
    );
}
