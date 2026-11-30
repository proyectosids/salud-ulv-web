// "Ordenar por" y "Orden" de un listado.
import type { SortOrder } from "../../../../core/application/usecases/users/filterUsers";
import { SelectField } from "./select-field";

const ASCENDING: { value: SortOrder; label: string } = { value: "asc", label: "Ascendente" };
const DESCENDING: { value: SortOrder; label: string } = { value: "desc", label: "Descendente" };

interface SortFieldsProps<K extends string> {
    options: { value: K; label: string }[];
    sortKey: K;
    order: SortOrder;
    onSortKey: (sortKey: K) => void;
    onOrder: (order: SortOrder) => void;
    // El orden descendente se ofrece primero (aportes y fechas).
    descendingFirst?: boolean;
}

export function SortFields<K extends string>({
    options, sortKey, order, onSortKey, onOrder, descendingFirst = false,
}: SortFieldsProps<K>) {
    return (
        <>
            <SelectField label="Ordenar por" value={sortKey} options={options}
                onChange={(e) => onSortKey(e.target.value as K)} />
            <SelectField label="Orden" value={order} onChange={(e) => onOrder(e.target.value as SortOrder)}
                options={descendingFirst ? [DESCENDING, ASCENDING] : [ASCENDING, DESCENDING]} />
        </>
    );
}
