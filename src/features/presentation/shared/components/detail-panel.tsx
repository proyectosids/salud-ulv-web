// Panel con el detalle de una persona, junto al listado. En pantallas angostas
// se abre encima: a un lado en tableta y desde abajo en el celular.
import type { ReactNode } from "react";
import { Card } from "./card";
import { LinkButton } from "./link-button";
import "./layout.css";

interface DetailPanelProps {
    // Nombre del panel para lectores de pantalla.
    label: string;
    userCode: string;
    name: string;
    onClose: () => void;
    children: ReactNode;
}

export function DetailPanel({ label, userCode, name, onClose, children }: DetailPanelProps) {
    return (
        <aside className="detail-panel" aria-label={label}>
            <Card>
                <div className="detail-header">
                    <div>
                        <span>Matrícula {userCode}</span>
                        <h2>{name}</h2>
                    </div>
                    <LinkButton onClick={onClose}>Cerrar</LinkButton>
                </div>
                {children}
            </Card>
        </aside>
    );
}
