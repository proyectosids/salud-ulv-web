import type { GroupImage, GroupImageTarget } from "../../../models/group-image";

// Consultar qué grupos tienen imagen.
export interface IListGroupImages {
    execute(): Promise<GroupImage[]>;
}

// Descargar la imagen de un grupo.
export interface IGetGroupImage {
    execute(target: GroupImageTarget): Promise<Blob>;
}

// Guardar la imagen de un grupo.
export interface ISaveGroupImage {
    execute(target: GroupImageTarget, image: Blob): Promise<void>;
}

// Quitar la imagen de un grupo.
export interface IRemoveGroupImage {
    execute(target: GroupImageTarget): Promise<void>;
}
