import type { GroupImage } from "../../../models/group-image";
import type { IGroupImageRepo } from "../../repos/group-image-repo";
import type { IListGroupImages } from "../../repos/usecases/group-image-usecases";

// Caso de uso: obtener qué grupos tienen imagen propia.
export class ListGroupImagesUseCase implements IListGroupImages {
    private readonly repo: IGroupImageRepo;

    constructor(repo: IGroupImageRepo) { this.repo = repo }

    execute(): Promise<GroupImage[]> {
        return this.repo.listImages();
    }
}
