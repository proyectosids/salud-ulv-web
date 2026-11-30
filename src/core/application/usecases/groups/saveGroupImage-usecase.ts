import type { GroupImageTarget } from "../../../models/group-image";
import type { IGroupImageRepo } from "../../repos/group-image-repo";
import type { ISaveGroupImage } from "../../repos/usecases/group-image-usecases";

// Caso de uso: guardar o reemplazar la imagen de un grupo.
export class SaveGroupImageUseCase implements ISaveGroupImage {
    private readonly repo: IGroupImageRepo;

    constructor(repo: IGroupImageRepo) { this.repo = repo }

    execute(target: GroupImageTarget, image: Blob): Promise<void> {
        return this.repo.saveImage(target, image);
    }
}
