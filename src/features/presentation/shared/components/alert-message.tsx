import "./components.css";

// Aviso de error; los lectores de pantalla lo anuncian.
export function AlertMessage({ message }: { message: string }) {
    return <p className="alert" role="alert">{message}</p>;
}
