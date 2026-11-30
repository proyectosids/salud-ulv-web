// UC-503: convierte en el navegador la foto elegida al formato que se guarda
// (JPG 16:9 comprimido). Al redibujarla se pierden la ubicación y los demás
// datos ocultos del archivo original.
import { cropArea, outputSize } from "../../core/application/usecases/groups/groupImages";

// Peso buscado; la API admite hasta 400 KB.
const TARGET_BYTES = 300 * 1024;
const QUALITIES = [0.85, 0.75, 0.65, 0.55, 0.45];

// Abre el archivo respetando su orientación. Falla si el navegador no lo entiende.
export function openImage(file: Blob): Promise<ImageBitmap> {
    return createImageBitmap(file, { imageOrientation: "from-image" });
}

// Dibuja en `canvas` el recorte elegido con las medidas finales.
export function drawCrop(canvas: HTMLCanvasElement, image: ImageBitmap, position: number): void {
    const crop = cropArea(image.width, image.height, position);
    const { width, height } = outputSize(crop.width);
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    // Fondo blanco: un PNG transparente quedaría negro al pasar a JPG.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
    new Promise<Blob>((resolve, reject) => canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("No se pudo convertir la imagen."))),
        "image/jpeg", quality,
    ));

// El JPG del recorte, bajando la calidad hasta que pese lo suficiente poco.
export async function convertImage(image: ImageBitmap, position: number): Promise<Blob> {
    const canvas = document.createElement("canvas");
    drawCrop(canvas, image, position);
    let blob = await toJpeg(canvas, QUALITIES[0]);
    for (const quality of QUALITIES.slice(1)) {
        if (blob.size <= TARGET_BYTES) break;
        blob = await toJpeg(canvas, quality);
    }
    return blob;
}
