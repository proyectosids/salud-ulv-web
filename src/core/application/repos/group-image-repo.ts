// UC-503: contrato de las imágenes de los grupos.
import type { GroupImage, GroupImageTarget } from "../../models/group-image";

export interface IGroupImageRepo {
    // Qué grupos tienen imagen propia.
    listImages(): Promise<GroupImage[]>;
    // El archivo de la imagen de un grupo.
    getImage(target: GroupImageTarget): Promise<Blob>;
    // Guardar o reemplazar (el JPG ya convertido).
    saveImage(target: GroupImageTarget, image: Blob): Promise<void>;
    removeImage(target: GroupImageTarget): Promise<void>;
}
