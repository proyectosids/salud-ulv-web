// UC-503: la imagen del encabezado del grupo y cómo el administrador la agrega,
// la cambia o la quita. Antes de guardar se ve cómo quedará y se elige qué parte.
// CAMBIO (más simple): los controles van sobre la propia imagen, se puede
// arrastrar el archivo hasta ella y el recorte se ajusta arrastrando.
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent, type PointerEvent } from "react";
import type { IGetGroupImage } from "../../../../core/application/repos/usecases/group-image-usecases";
import {
    ACCEPTED_TYPES, cropArea, fileProblem, SHARP_WIDTH, type ResolvedImage,
} from "../../../../core/application/usecases/groups/groupImages";
import type { GroupImageTarget } from "../../../../core/models/group-image";
import { convertImage, drawCrop, openImage } from "../../../services/image-converter";
import { AlertMessage } from "../../shared/components/alert-message";
import { Button } from "../../shared/components/button";
import { CameraIcon, TrashIcon } from "../../shared/components/icons";
import { LinkButton } from "../../shared/components/link-button";
import { GroupPicture } from "./group-picture";
import "./group-image.css";

// Cuánto se queda el aviso de que se hizo el cambio.
const DONE_MS = 4000;
// Cuánto mueve el recorte cada pulsación de una flecha.
const KEY_STEP = 0.05;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export interface GroupImageActions {
    getImage: IGetGroupImage;
    // Devuelven por qué fallaron; null = se hizo.
    save: (target: GroupImageTarget, image: Blob) => Promise<string | null>;
    remove: (target: GroupImageTarget) => Promise<string | null>;
}

interface GroupImageEditorProps {
    target: GroupImageTarget;
    name: string;
    // La que le toca hoy; null = ninguna.
    resolved: ResolvedImage | null;
    actions: GroupImageActions;
}

export function GroupImageEditor({ target, name, resolved, actions }: GroupImageEditorProps) {
    // La foto elegida que aún no se guarda y qué parte se ve (0 a 1).
    const [draft, setDraft] = useState<ImageBitmap | null>(null);
    const [position, setPosition] = useState(0.5);
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState(false);
    // Hay un archivo arrastrándose encima.
    const [over, setOver] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const file = useRef<HTMLInputElement>(null);
    // Dónde empezó el arrastre del recorte.
    const drag = useRef<{ x: number; y: number; position: number } | null>(null);

    useEffect(() => {
        if (draft && canvas.current) drawCrop(canvas.current, draft, position);
    }, [draft, position]);

    // Libera la foto al cambiarla o al salir.
    useEffect(() => () => draft?.close(), [draft]);

    useEffect(() => {
        if (!done) return;
        const timer = setTimeout(() => setDone(null), DONE_MS);
        return () => clearTimeout(timer);
    }, [done]);

    const own = resolved != null && resolved.inheritedFrom == null;
    const crop = draft ? cropArea(draft.width, draft.height, position) : null;
    const horizontal = draft != null && crop != null && draft.width - crop.width > 1;
    const movable = draft != null && crop != null && (horizontal || draft.height - crop.height > 1);

    const pick = () => file.current?.click();

    // La foto elegida en el explorador o soltada sobre la imagen.
    const open = async (chosen: File | undefined) => {
        if (!chosen || busy) return;
        setDone(null);
        setConfirming(false);
        const problem = fileProblem(chosen);
        if (problem) return setError(problem);
        try {
            const image = await openImage(chosen);
            setError(null);
            setPosition(0.5);
            setDraft(image);
        } catch {
            setError("No se pudo abrir la imagen. Elige un JPG, PNG o WebP.");
        }
    };

    const choose = (event: ChangeEvent<HTMLInputElement>) => {
        const chosen = event.target.files?.[0];
        // Permite volver a elegir el mismo archivo.
        event.target.value = "";
        void open(chosen);
    };

    const dragOver = (event: DragEvent<HTMLDivElement>) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setOver(true);
    };
    const dragLeave = (event: DragEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
    };
    const drop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setOver(false);
        void open(event.dataTransfer.files[0]);
    };

    const finish = (problem: string | null, success: string) => {
        setBusy(false);
        setError(problem);
        if (problem) return;
        setDraft(null);
        setConfirming(false);
        setDone(success);
    };

    const save = async () => {
        if (!draft) return;
        setBusy(true);
        setError(null);
        try {
            const image = await convertImage(draft, position);
            finish(await actions.save(target, image), "Imagen guardada.");
        } catch {
            finish("No se pudo convertir la imagen.", "");
        }
    };

    const remove = async () => {
        setBusy(true);
        finish(await actions.remove(target), "Imagen quitada.");
    };

    // Arrastrar (o las flechas) mueve el recorte en el eje en el que sobra imagen.
    const startDrag = (event: PointerEvent<HTMLCanvasElement>) => {
        if (!movable) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, position };
    };
    const moveDrag = (event: PointerEvent<HTMLCanvasElement>) => {
        if (!drag.current || !draft || !crop) return;
        const box = event.currentTarget.getBoundingClientRect();
        // Cuánto de la foto original recorre un píxel de pantalla.
        const scale = crop.width / box.width;
        const moved = horizontal ? event.clientX - drag.current.x : event.clientY - drag.current.y;
        const spare = horizontal ? draft.width - crop.width : draft.height - crop.height;
        setPosition(clamp(drag.current.position - (moved * scale) / spare));
    };
    const endDrag = () => { drag.current = null; };
    const pressKey = (event: KeyboardEvent<HTMLCanvasElement>) => {
        const back = horizontal ? "ArrowLeft" : "ArrowUp";
        const forward = horizontal ? "ArrowRight" : "ArrowDown";
        if (!movable || (event.key !== back && event.key !== forward)) return;
        event.preventDefault();
        setPosition((value) => clamp(value + (event.key === forward ? KEY_STEP : -KEY_STEP)));
    };

    return (
        <div className="group-image">
            <div className={over ? "group-image-frame is-over" : "group-image-frame"}
                onDragOver={dragOver} onDragLeave={dragLeave} onDrop={drop}>
                {draft ? (
                    <canvas ref={canvas} className={movable ? "group-picture is-movable" : "group-picture"}
                        {...(movable ? {
                            role: "slider", tabIndex: 0, "aria-valuemin": 0, "aria-valuemax": 100,
                            "aria-valuenow": Math.round(position * 100),
                            "aria-label": "Vista previa. Arrastra o usa las flechas para elegir qué parte se ve",
                        } : { role: "img", "aria-label": "Vista previa de la imagen" })}
                        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag}
                        onPointerCancel={endDrag} onKeyDown={pressKey} />
                ) : resolved ? (
                    <GroupPicture getImage={actions.getImage} image={resolved.image} name={name} />
                ) : (
                    <button type="button" className="group-picture group-picture-empty group-image-add"
                        onClick={pick}>
                        <CameraIcon />
                        <span>Agregar imagen</span>
                        <small>o arrástrala aquí</small>
                    </button>
                )}

                {draft && movable && <span className="group-image-hint">Arrastra para ajustar</span>}

                {!draft && resolved && !confirming && (
                    <div className="group-image-overlay">
                        <button type="button" className="group-image-chip" onClick={pick}>
                            <CameraIcon />
                            {own ? "Cambiar" : "Usar otra"}
                        </button>
                        {own && (
                            <button type="button" className="group-image-chip" aria-label="Quitar imagen"
                                title="Quitar imagen" onClick={() => { setDone(null); setConfirming(true); }}>
                                <TrashIcon />
                            </button>
                        )}
                    </div>
                )}
            </div>

            <input ref={file} type="file" accept={ACCEPTED_TYPES.join(",")} hidden onChange={choose} />

            {draft && (
                <div className="group-image-actions">
                    <Button onClick={save} disabled={busy}>{busy ? "Guardando..." : "Guardar"}</Button>
                    <LinkButton disabled={busy}
                        onClick={() => { setDraft(null); setError(null); }}>Cancelar</LinkButton>
                </div>
            )}
            {confirming && (
                <div className="group-image-actions">
                    <span>¿Quitar la imagen de {name}?</span>
                    <Button onClick={remove} disabled={busy}>{busy ? "Quitando..." : "Sí, quitar"}</Button>
                    <LinkButton disabled={busy} onClick={() => setConfirming(false)}>Cancelar</LinkButton>
                </div>
            )}

            {draft && crop && crop.width < SHARP_WIDTH && (
                <p className="list-count">La imagen es pequeña y puede verse borrosa.</p>
            )}
            {!draft && resolved?.inheritedFrom && (
                <p className="list-count">Imagen heredada de {resolved.inheritedFrom}.</p>
            )}
            {error && <AlertMessage message={error} />}
            {done && <p role="status" className="list-count">{done}</p>}
        </div>
    );
}
