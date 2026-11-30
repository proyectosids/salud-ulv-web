import type { GroupImageTarget } from "../../../models/group-image";
import type { IGroupImageRepo } from "../../repos/group-image-repo";
import type { IGetGroupImage } from "../../repos/usecases/group-image-usecases";

// Caso de uso: descargar la imagen de un grupo.
export class GetGroupImageUseCase implements IGetGroupImage {
    private readonly repo: IGroupImageRepo;

    constructor(repo: IGroupImageRepo) { this.repo = repo }

    execute(target: GroupImageTarget): Promise<Blob> {
        return this.repo.getImage(target);
    }
}
