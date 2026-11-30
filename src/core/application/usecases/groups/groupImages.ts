// UC-503: qué imagen le toca a un grupo y cómo se recorta la que se sube.
import type { Group } from "../../../models/group";
import type { GroupImage, GroupImageTarget } from "../../../models/group-image";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_WIDTH = 1280;
// La API no acepta menos de este ancho.
export const MIN_IMAGE_WIDTH = 320;
// Con menos píxeles que estos en el recorte puede verse borrosa.
export const SHARP_WIDTH = 640;

export interface ResolvedImage {
    image: GroupImage;
    // Nombre del grupo del que viene; null = es la propia.
    inheritedFrom: string | null;
}

// La propia o, en un grupo ULV, la del superior más cercano que tenga una.
export function resolveImage(images: GroupImage[], groups: Group[], target: GroupImageTarget): ResolvedImage | null {
    const own = (id: number) => images.find((image) => image.kind === target.kind && image.id === id);
    const mine = own(target.id);
    if (mine) return { image: mine, inheritedFrom: null };
    if (target.kind === "activity") return null;

    const byID = new Map(groups.map((group) => [group.groupID, group]));
    let parent = byID.get(byID.get(target.id)?.parentGroupID ?? -1);
    while (parent) {
        const image = own(parent.groupID);
        if (image) return { image, inheritedFrom: parent.name };
        parent = byID.get(parent.parentGroupID ?? -1);
    }
    return null;
}

// El grupo del organigrama que representa a "toda la universidad": la raíz.
export function rootGroupID(groups: Group[]): number | null {
    const roots = groups.filter((group) => group.parentGroupID == null);
    return roots.length === 1 ? roots[0].groupID : null;
}

export interface Crop {
    x: number;
    y: number;
    width: number;
    height: number;
}

// El recorte 16:9 más grande que cabe. `position` (0 a 1) lo mueve en el único
// eje en el que sobra imagen.
export function cropArea(width: number, height: number, position: number): Crop {
    const wide = width / height > 16 / 9;
    const cropWidth = wide ? (height * 16) / 9 : width;
    const cropHeight = wide ? height : (width * 9) / 16;
    const at = Math.min(1, Math.max(0, position));
    return {
        x: (width - cropWidth) * at,
        y: (height - cropHeight) * at,
        width: cropWidth,
        height: cropHeight,
    };
}

// Medidas del archivo a guardar: nunca más de 1280 de ancho y siempre 16:9.
export function outputSize(cropWidth: number): { width: number; height: number } {
    const wanted = Math.min(IMAGE_WIDTH, Math.max(MIN_IMAGE_WIDTH, cropWidth));
    const width = Math.round(wanted / 16) * 16;
    return { width, height: (width / 16) * 9 };
}

// Por qué no se puede usar el archivo; null = se puede.
export function fileProblem(file: { type: string; size: number }): string | null {
    if (!ACCEPTED_TYPES.includes(file.type)) return "Elige una imagen JPG, PNG o WebP.";
    if (file.size > MAX_FILE_BYTES) return "La imagen pesa demasiado: el máximo es 10 MB.";
    return null;
}
