// UC-602: en grupos, comparación y un usuario se elige si van las estadísticas.
export type Include = "data" | "statistics";

export const INCLUDE_OPTIONS: { value: Include; label: string }[] =
    [{ value: "data", label: "Solo datos" }, { value: "statistics", label: "Datos y estadísticas" }];
