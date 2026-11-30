// group-image-states.ts (UC-503): qué grupos tienen imagen, su descarga y los
// cambios que hace el administrador.
import { useCallback, useEffect, useState } from "react";
import type {
    IGetGroupImage, IListGroupImages, IRemoveGroupImage, ISaveGroupImage,
} from "../../../core/application/repos/usecases/group-image-usecases";
import { ApiError } from "../../../core/models/api-error";
import type { GroupImage, GroupImageTarget } from "../../../core/models/group-image";

export interface GroupImageUseCases {
    listImages: IListGroupImages;
    getImage: IGetGroupImage;
    saveImage: ISaveGroupImage;
    removeImage: IRemoveGroupImage;
}

const message = (reason: unknown) => (reason instanceof ApiError ? reason.message : "Error inesperado");
const expired = (reason: unknown) => reason instanceof ApiError && reason.reason === "unauthorized";

// `usecases` y `onUnauthorized` deben ser estables.
export const useGroupImages = (usecases: GroupImageUseCases, onUnauthorized: () => void) => {
    // null mientras no se sabe qué grupos tienen imagen.
    const [images, setImages] = useState<GroupImage[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    // Cambiar este número vuelve a consultar.
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        usecases.listImages.execute().then((list) => {
            if (!active) return;
            setImages(list);
            setError(null);
        }).catch((reason: unknown) => {
            if (!active) return;
            if (expired(reason)) return onUnauthorized();
            setError(message(reason));
        });
        return () => { active = false };
    }, [attempt, usecases, onUnauthorized]);

    const reload = useCallback(() => setAttempt((value) => value + 1), []);

    // Devuelven por qué fallaron; null = se hizo.
    const change = useCallback(async (action: () => Promise<void>): Promise<string | null> => {
        try {
            await action();
        } catch (reason) {
            if (expired(reason)) onUnauthorized();
            return message(reason);
        }
        reload();
        return null;
    }, [onUnauthorized, reload]);

    const save = useCallback((target: GroupImageTarget, image: Blob) =>
        change(() => usecases.saveImage.execute(target, image)), [change, usecases]);
    const remove = useCallback((target: GroupImageTarget) =>
        change(() => usecases.removeImage.execute(target)), [change, usecases]);

    return { images, error, reload, save, remove };
};

// La dirección local de la imagen descargada, o null mientras llega o si falla
// (entonces se ve el fondo de color). `getImage` debe ser estable.
export const useGroupImageUrl = (getImage: IGetGroupImage, image: GroupImage | null) => {
    const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null);
    const kind = image?.kind;
    const id = image?.id;
    const version = image?.version;
    const key = image ? `${kind}:${id}:${version}` : null;

    useEffect(() => {
        if (!kind || id === undefined || !version) return;
        let active = true;
        let url: string | null = null;
        getImage.execute({ kind, id }).then((blob) => {
            if (!active) return;
            url = URL.createObjectURL(blob);
            setLoaded({ key: `${kind}:${id}:${version}`, url });
        }).catch(() => { /* Sin imagen se muestra el fondo de color. */ });
        return () => {
            active = false;
            if (url) URL.revokeObjectURL(url);
        };
    }, [getImage, kind, id, version]);

    return loaded && loaded.key === key ? loaded.url : null;
};
