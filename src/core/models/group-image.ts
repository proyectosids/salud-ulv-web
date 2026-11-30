// UC-503: imagen de un grupo.

// "ulv" = grupo del organigrama · "activity" = grupo de actividad.
export type GroupImageKind = "ulv" | "activity";

export interface GroupImageTarget {
    kind: GroupImageKind;
    id: number;
}

// Una imagen propia de un grupo (GET /admin/groups/images). `version` cambia
// cuando cambia la imagen.
export interface GroupImage extends GroupImageTarget {
    version: string;
}
