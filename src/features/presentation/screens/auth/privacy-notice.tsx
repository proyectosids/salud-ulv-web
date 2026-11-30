// UC-001: aviso con la política de privacidad, el mismo enlace de la app.
// Perfil: el enlace pasó a shared/links porque también lo usa el perfil.
import { PRIVACY_URL } from "../../shared/links";

export function PrivacyNotice({ action }: { action: string }) {
    return (
        <p className="login-privacy">
            {action}, está aceptando nuestra{" "}
            <a href={PRIVACY_URL} target="_blank" rel="noreferrer">Política de Privacidad</a>.
        </p>
    );
}
