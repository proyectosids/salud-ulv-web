// Pares dato-valor en columnas (datos de un usuario o de un grupo).
import type { ReactNode } from "react";
import "./layout.css";

export interface Fact {
    label: string;
    value: ReactNode;
    // Ocupa dos columnas (p. ej. el correo).
    wide?: boolean;
}

export function FactList({ facts }: { facts: Fact[] }) {
    return (
        <dl className="fact-list">
            {facts.map((fact) => (
                <div key={fact.label} className={fact.wide ? "is-wide" : undefined}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                </div>
            ))}
        </dl>
    );
}
