import type { GroupImageTarget } from "../../../models/group-image";
import type { IGroupImageRepo } from "../../repos/group-image-repo";
import type { IRemoveGroupImage } from "../../repos/usecases/group-image-usecases";

// Caso de uso: quitar la imagen propia de un grupo.
export class RemoveGroupImageUseCase implements IRemoveGroupImage {
    private readonly repo: IGroupImageRepo;

    constructor(repo: IGroupImageRepo) { this.repo = repo }

    execute(target: GroupImageTarget): Promise<void> {
        return this.repo.removeImage(target);
    }
}
