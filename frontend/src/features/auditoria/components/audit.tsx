"use client";

import { Table } from "../../../components/table";
import { money } from "../../../lib/format";

import type { AuditProps } from "../types/Audit";
import { useAuditDirectory } from "../hooks/use-audit-directory";

export default function Audit(props: AuditProps) {
  const { audit } = props;
  const directory = useAuditDirectory(audit);
  return (
    <div className="audit-workspace">
      <div className="workspace-metrics">
        <div>
          <span>Registros en esta página</span>
          <strong>{audit.length}</strong>
        </div>
        <div>
          <span>Participantes</span>
          <strong>{directory.participants}</strong>
        </div>
        <div>
          <span>Tipos de operación</span>
          <strong>{directory.operations.length}</strong>
        </div>
      </div>
      <section className="panel audit-panel">
        <div className="section-row">
          <div>
            <span className="eyebrow">TRAZABILIDAD</span>
            <h2>Registro de operaciones</h2>
          </div>
          <span className="count-badge">
            {audit.length} registros en esta página
          </span>
        </div>
        <div className="directory-controls">
          <input
            aria-label="Buscar operaciones"
            placeholder="Buscar por referencia, participante o detalle"
            value={directory.query}
            onChange={(event) => directory.setQuery(event.target.value)}
          />
          <select
            aria-label="Filtrar operación"
            value={directory.operation}
            onChange={(event) => directory.setOperation(event.target.value)}
          >
            <option value="">Todas las operaciones</option>
            {directory.operations.map((operation) => (
              <option key={operation}>{operation}</option>
            ))}
          </select>
        </div>
        <Table
          rows={directory.filtered}
          labels={{
            fecha_registro: "Fecha y hora",
            tipo_movimiento: "Operación",
            monto: "Monto",
            id_usuario: "Participante",
            id_subasta: "Subasta",
            detalle: "Detalle",
          }}
          renderCell={(row, column) =>
            column === "fecha_registro" ? (
              new Date(row.fecha_registro).toLocaleString("es-EC")
            ) : column === "monto" ? (
              row.monto === null ? (
                "—"
              ) : (
                money(row.monto)
              )
            ) : column === "tipo_movimiento" ? (
              <span className="status">{row.tipo_movimiento}</span>
            ) : column === "id_usuario" || column === "id_subasta" ? (
              <span className="record-id" title={row[column] ?? undefined}>
                {row[column]?.slice(0, 8) || "—"}
              </span>
            ) : (
              row[column] || "—"
            )
          }
          columns={[
            "fecha_registro",
            "tipo_movimiento",
            "monto",
            "id_usuario",
            "id_subasta",
            "detalle",
          ]}
        />
      </section>
    </div>
  );
}
