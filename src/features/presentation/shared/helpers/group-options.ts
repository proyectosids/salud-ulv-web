// El árbol de grupos como opciones de un selector. Antes estaba en
// screens/export; ahora también lo usa el selector compartido "Grupo ULV".
import { subgroups, topLevel } from "../../../../core/application/usecases/users/groupSummary";
import type { Group } from "../../../../core/models/group";

// El árbol de grupos en una sola lista; la sangría muestra de quién depende cada uno.
export function groupOptions(groups: Group[]) {
    const walk = (level: Group[], depth: number): { value: string; label: string }[] =>
        level.flatMap((group) => [
            { value: String(group.groupID), label: `${"   ".repeat(depth)}${group.name}` },
            ...walk(subgroups(groups, group.groupID), depth + 1),
        ]);
    return [{ value: "", label: "Todos" }, ...walk(topLevel(groups), 0)];
}
