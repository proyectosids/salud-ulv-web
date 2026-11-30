// UC-001, pasos 9 a 11: cuenta creada, enlaces de la app y regreso al inicio de sesión.
import { Button } from "../../shared/components/button";

// Pega aquí los enlaces de las tiendas; mientras estén vacíos se muestra el aviso.
const STORES = [
    { name: "Google Play", url: "", pending: "Enlace próximamente" },
    { name: "App Store", url: "", pending: "Próximamente" },
];

export function RegisterDone({ onBack }: { onBack: () => void }) {
    return (
        <div className="login-form" role="status">
            <h2>Cuenta creada</h2>
            <p>Para entrar a este panel, un administrador debe darte acceso.</p>
            <p>Con la misma cuenta ya puedes iniciar sesión en la aplicación móvil de Salud ULV.</p>

            <ul className="store-links">
                {STORES.map((store) => (
                    <li key={store.name}>
                        {store.url
                            ? <a href={store.url} target="_blank" rel="noreferrer">Descargar en {store.name}</a>
                            : <span>{store.name}: {store.pending}</span>}
                    </li>
                ))}
            </ul>

            <Button fullWidth onClick={onBack}>Volver al inicio de sesión</Button>
        </div>
    );
}
