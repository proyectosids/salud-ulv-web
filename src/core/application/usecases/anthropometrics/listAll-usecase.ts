import type { Anthropometric } from "../../../models/anthropometric";
import type { IAnthroRepo } from "../../repos/anthro-repo";
import type { IListAllAnthropometrics } from "../../repos/usecases/anthro-usecases";


export class ListAllAnthropometricsUseCase implements IListAllAnthropometrics{
    private readonly repo: IAnthroRepo;

    constructor(repo: IAnthroRepo ){this.repo = repo}

    // UC-301: la lista vacía es una respuesta válida; los fallos se propagan.
    execute(): Promise<Anthropometric[]>{
        return this.repo.listAll();
    }
}
