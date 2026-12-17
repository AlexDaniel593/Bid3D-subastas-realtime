"use client";

import { Table } from "../../../components/table";

import type { AuditProps } from "../types/Audit";

export default function Audit(props: AuditProps) {
  const { audit } = props;
  return (
    <section className="panel">
      <Table
        rows={audit}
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
