// UC-601: estado de la descarga.
// UC-602: la descarga puede ser de datos, gráficas o ambos.
import { useState } from "react";
import type { IExportData } from "../../../core/application/repos/usecases/export-usecases";
import type { ExportBundle, ExportChoice } from "../../../core/models/export";

interface ExportState {
    status: "idle" | "working" | "done" | "error";
    // Qué se pidió descargar; si cambia la elección, el aviso deja de mostrarse.
    request: string;
    fileNames: string[];
}

const initial: ExportState = { status: "idle", request: "", fileNames: [] };

export const useExport = (usecase: IExportData, bundle: ExportBundle, choice: ExportChoice) => {
    const [state, setState] = useState<ExportState>(initial);
    const request = JSON.stringify([choice, bundle]);

    const download = async () => {
        setState({ status: "working", request, fileNames: [] });
        try {
            const fileNames = await usecase.execute(bundle, choice);
            setState({ status: "done", request, fileNames });
        } catch {
            setState({ status: "error", request, fileNames: [] });
        }
    };

    const { status, fileNames } = state.request === request ? state : initial;
    return { status, fileNames, download };
};
