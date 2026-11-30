// UC-602: el periodo en uso de un grupo o de la comparación, y cómo se escribe.
import type { GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { dayNumber, periodKey, periodLabel } from "../../../../core/application/usecases/users/userPeriods";
import type { GroupViewRequest } from "./export-requests";

export function today(): number {
    const now = new Date();
    return dayNumber(now.getFullYear(), now.getMonth(), now.getDate());
}

// Si no se ha elegido, el actual (como en la web).
export function currentPeriod(view: GroupViewRequest): { mode: GroupPeriod; period: number; label: string } {
    const anthro = view.section === "anthro";
    const mode = anthro ? view.anthroMode : view.mode;
    if (mode === "all") return { mode, period: 0, label: "Todo" };
    const period = (anthro ? view.anthroPeriod : view.period) ?? periodKey(today(), mode);
    return { mode, period, label: periodLabel(period, mode) };
}
