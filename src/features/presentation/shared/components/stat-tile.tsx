import "./components.css";

// Recuadro con un dato destacado; `detail` va en pequeño debajo.
export function StatTile({ label, value, detail }: { label: string; value: string; detail?: string }) {
    return (
        <div className="stat-tile">
            <span>{label}</span>
            <strong>{value}</strong>
            {detail && <small>{detail}</small>}
        </div>
    );
}
