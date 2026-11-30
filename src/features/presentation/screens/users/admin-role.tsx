// UC-003: si la persona es administradora y el botón para darle o quitarle el rol,
// con confirmación. Es lo único que el panel modifica de un usuario.
// La confirmación usa la ventana compartida (modal).
import { useState } from "react";
import type { ISetAdmin } from "../../../../core/application/repos/usecases/user-usecases";
import { fullName, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import type { UserProfile } from "../../../../core/models/user-data";
import { useAdminRole } from "../../hooks/user-states";
import { AlertMessage } from "../../shared/components/alert-message";
import { Button } from "../../shared/components/button";
import { LinkButton } from "../../shared/components/link-button";
import { Modal } from "../../shared/components/modal";

interface AdminRoleProps {
    user: UserProfile;
    // La propia cuenta no puede quitarse el rol.
    isSelf: boolean;
    usecase: ISetAdmin;
    onUnauthorized: () => void;
}

export function AdminRole({ user, isSelf, usecase, onUnauthorized }: AdminRoleProps) {
    const { admin, saving, error, done, change, reset } =
        useAdminRole(usecase, user.userCode, user.isAdmin === true, onUnauthorized);
    const [confirming, setConfirming] = useState(false);
    const name = fullName(user) || NO_DATA;
    const action = admin ? "Quitar administrador" : "Hacer administrador";

    const open = () => {
        reset();
        setConfirming(true);
    };
    const close = () => setConfirming(false);
    const confirm = async () => {
        if (await change(!admin)) close();
    };

    return (
        <section className="user-role" aria-label="Rol de administrador">
            <div>
                <strong>{admin ? "Es administrador" : "No es administrador"}</strong>
                {isSelf && <p>Es tu cuenta: no puedes quitarte el rol.</p>}
                <p role="status">{done}</p>
            </div>
            {!isSelf && <Button onClick={open}>{action}</Button>}

            {/* Mientras se guarda, la tecla Escape no cierra la confirmación. */}
            {confirming && (
                <Modal title={`¿${action}?`} onClose={close} busy={saving} actions={(
                    <>
                        <LinkButton disabled={saving} onClick={close}>Cancelar</LinkButton>
                        <Button onClick={confirm} disabled={saving}>
                            {saving ? "Guardando..." : error ? "Reintentar" : "Confirmar"}
                        </Button>
                    </>
                )}>
                    <dl>
                        <dt>Nombre completo</dt>
                        <dd>{name}</dd>
                        <dt>Matrícula</dt>
                        <dd>{user.userCode}</dd>
                        <dt>Correo electrónico</dt>
                        <dd>{user.email || NO_DATA}</dd>
                    </dl>
                    <p>
                        {admin
                            ? "Perderá el acceso al panel administrativo de inmediato. Conserva su cuenta y sus datos."
                            : "Podrá entrar al panel administrativo y consultar los datos de todos los usuarios."}
                    </p>

                    {error && <AlertMessage message={error} />}
                </Modal>
            )}
        </section>
    );
}
