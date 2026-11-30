import type { ExportBundle, ExportChoice } from "../../../models/export";

// Descargar datos, gráficas o ambos; devuelve los nombres de los archivos.
export interface IExportData {
    execute(bundle: ExportBundle, choice: ExportChoice): Promise<string[]>;
}
