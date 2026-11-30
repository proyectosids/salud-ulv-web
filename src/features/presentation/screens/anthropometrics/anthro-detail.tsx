// UC-301: detalle de un registro, con Bajo / Normal / Alto según los rangos de la app.
// Usa el panel de detalle compartido.
import { FIELDS, formatValue, readValue } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { classify, hasRange, rangeFor } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import { formatInstant, fullName, genderLabel, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import { Button } from "../../shared/components/button";
import { DetailPanel } from "../../shared/components/detail-panel";
import { StatusBadge } from "./status-badge";

interface AnthroDetailProps {
    record: Anthropometric;
    onClose: () => void;
    onEvolution: () => void;
}

export function AnthroDetail({ record, onClose, onEvolution }: AnthroDetailProps) {
    return (
        <DetailPanel label="Detalle del registro" userCode={record.userCode} name={fullName(record) || NO_DATA}
            onClose={onClose}>
            <p className="anthro-meta">
                {genderLabel(record)} · {record.age == null ? "Edad sin dato" : `${record.age} años`} ·
                registro del {formatInstant(record.registeredAt)}
            </p>
            <dl>
                {FIELDS.map((field) => {
                    const value = readValue(record, field.id);
                    const range = rangeFor(field.id, record.gender);
                    const status = classify(value, field.id, record.gender);
                    return (
                        <div key={field.id}>
                            <dt>{field.label}</dt>
                            <dd>
                                {formatValue(value, field.decimals)}{value != null && field.unit && ` ${field.unit}`}
                                {status && <StatusBadge status={status} />}
                            </dd>
                            <dd className="anthro-range">
                                {range ? `Normal: ${range.min} a ${range.max}`
                                    : hasRange(field.id) ? "Sin género registrado: no se clasifica"
                                    : "Sin rango de referencia"}
                            </dd>
                        </div>
                    );
                })}
            </dl>
            <Button onClick={onEvolution}>Ver su evolución</Button>
        </DetailPanel>
    );
}
