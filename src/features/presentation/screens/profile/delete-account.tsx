// Perfil: eliminar la propia cuenta, confirmando con el correo.
import { useState, type FormEvent } from "react";
import type { IDeleteAccount } from "../../../../core/application/repos/usecases/account-usecases";
import { useDeleteAccount } from "../../hooks/account-states";
import { AlertMessage } from "../../shared/components/alert-message";
import { Modal } from "../../shared/components/modal";
import { TextField } from "../../shared/components/text-field";

interface DeleteAccountProps {
    email: string;
    usecase: IDeleteAccount;
    onDeleted: () => void;
    onClose: () => void;
}

export function DeleteAccount({ email, usecase, onDeleted, onClose }: DeleteAccountProps) {
    const { loading, error, remove } = useDeleteAccount(usecase, onDeleted);
    const [confirmation, setConfirmation] = useState("");

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!loading) remove(email, confirmation);
    };

    return (
        <Modal title="Eliminar cuenta" onClose={onClose} busy={loading}>
            <form className="modal-form" noValidate onSubmit={submit}>
                <p>
                    Se perderán todos los datos y el progreso de <strong>{email}</strong>, en la web y en la
                    aplicación. Esta acción no se puede deshacer.
                </p>
                <TextField label="Escribe tu correo para confirmar" name="confirm-email" type="email"
                    autoComplete="off" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
                {error && <AlertMessage message={error} />}
                <button type="submit" className="button button-full profile-danger-button"
                    disabled={loading || confirmation.trim() === ""}>
                    {loading ? "Eliminando..." : "Eliminar mi cuenta"}
                </button>
            </form>
        </Modal>
    );
}
