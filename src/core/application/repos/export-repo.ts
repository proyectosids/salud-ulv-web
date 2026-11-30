import type { PlannedFile } from "../../models/export";

// UC-601: escribe los archivos y los entrega a las descargas; lo implementa
// features/services/export-services.
// UC-602: recibe todos a la vez, para no descargar nada si alguno falla.
export interface IExportRepo {
    save(files: PlannedFile[]): Promise<void>;
}
