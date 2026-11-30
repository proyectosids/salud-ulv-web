// Tarjeta de "no se pudo consultar", con "Reintentar" cuando tiene sentido.
// Antes se repetía en casi todas las pantallas.
import { AlertMessage } from "./alert-message";
import { Button } from "./button";
import { Card } from "./card";
import "./layout.css";

export function ErrorCard({ message, onRetry }: { message: string; onRetry?: () => void }) {
    return (
        <Card>
            <div className="error-card">
                <AlertMessage message={message} />
                {onRetry && <Button onClick={onRetry}>Reintentar</Button>}
            </div>
        </Card>
    );
}
