// Grupo ULV de GET /admin/groups. El árbol mezcla tipos: las escuelas (de
// estudiantes) cuelgan de un departamento de empleados.
export interface Group {
    groupID: number;
    // Grupo del que depende (null = raíz).
    parentGroupID: number | null;
    // 1 empleados, 2 estudiantes.
    typeID: number;
    name: string;
    // Vicerrectoría, Departamento, Área, Escuela...
    levelName: string;
    // false = solo agrupa a otros (Rectoría y vicerrectorías).
    isJoinable: boolean;
}
