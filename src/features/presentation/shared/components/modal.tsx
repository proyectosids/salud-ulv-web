// Ventana sobre la página. Se abre al montarse; quien la usa la quita al cerrar.
// Sus estilos pasaron de profile-screen.css a modal.css y `actions` permite
// cambiar el botón "Cerrar" (la usa la confirmación de administrador).
import { useEffect, useId, useRef, type ReactNode } from "react";
import { LinkButton } from "./link-button";
import "./modal.css";

interface ModalProps {
    title: string;
    children: ReactNode;
    onClose: () => void;
    // Mientras se guarda no se puede cerrar.
    busy?: boolean;
    // Botones del pie; sin ellos solo va "Cerrar".
    actions?: ReactNode;
}

export function Modal({ title, children, onClose, busy = false, actions }: ModalProps) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    return (
        <dialog ref={dialog} className="modal" aria-labelledby={titleId}
            onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}
            onClose={() => { if (!dialog.current?.open) onClose(); }}>
            <h2 id={titleId}>{title}</h2>
            {children}
            <div className="modal-actions">
                {actions ?? <LinkButton disabled={busy} onClick={onClose}>Cerrar</LinkButton>}
            </div>
        </dialog>
    );
}
