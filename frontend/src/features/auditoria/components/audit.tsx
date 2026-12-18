"use client";

import { Table } from "../../../components/table";
import { money } from "../../../lib/format";

import type { AuditProps } from "../types/Audit";

export default function Audit(props: AuditProps) {
  const { audit } = props;
  return (
    <section className="panel">
      <div className="section-row">
        <div>
          <span className="eyebrow">TRAZABILIDAD</span>
          <h2>Registro de operaciones</h2>
        </div>
        <span className="count-badge">
          {audit.length} registros en esta página
        </span>
      </div>
      <Table
        rows={audit}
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
  );
}
