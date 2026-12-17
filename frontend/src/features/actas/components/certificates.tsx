"use client";
import { money } from "../../../lib/format";

import { Empty } from "../../../components/empty";

import type { CertificatesProps } from "../types/Certificates";

export default function Certificates(props: CertificatesProps) {
  const { actas, busy, download } = props;
  return (
    <section className="panel">
      {actas.length ? (
        actas.map((a) => (
          <div className="acta-row" key={a.id_acta}>
            <span className="document-icon">▤</span>
            <div>
              <h3>{a.resultado}</h3>
              <p>
                {new Date(a.fecha_emision).toLocaleString("es-EC")} ·{" "}
                {a.monto_final ? money(a.monto_final) : "Sin ofertas"}
              </p>
              <small className="muted">Subasta {a.id_subasta}</small>
            </div>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void download(a.id_acta)}
            >
              Descargar PDF ↓
            </button>
          </div>
        ))
      ) : (
        <Empty>Aún no tienes actas</Empty>
      )}
    </section>
  );
}
