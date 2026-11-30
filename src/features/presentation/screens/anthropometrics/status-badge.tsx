// Bajo / Normal / Alto, con texto además del color.
import type { RangeStatus } from "../../../../core/application/usecases/anthropometrics/anthroRanges";

const TONES: Record<RangeStatus, string> = { Bajo: "tone-fill-1", Normal: "tone-fill-6", Alto: "tone-fill-2" };

export function StatusBadge({ status }: { status: RangeStatus }) {
    return (
        <span className="status-badge">
            <span className={`legend-dot ${TONES[status]}`} aria-hidden="true" />
            {status}
        </span>
    );
}
