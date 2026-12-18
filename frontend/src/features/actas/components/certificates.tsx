"use client";

import { money } from "../../../lib/format";
import { Empty } from "../../../components/empty";
import { AnimatedView } from "../../../components/animated-view";
import { useCertificates } from "../hooks/use-certificates";
import type { CertificatesProps } from "../types/Certificates";
import { Icon } from "../../../components/icon";

export default function Certificates({
  actas,
  busy,
  download,
}: CertificatesProps) {
  const { selected, select } = useCertificates(actas);
  if (!selected)
    return (
      <section className="panel">
        <Empty>Aún no tienes actas</Empty>
      </section>
    );
  return (
    <div className="certificates-layout">
      <aside className="panel certificate-list">
        <span className="eyebrow">TUS DOCUMENTOS</span>
        <h2>
          Actas disponibles <span className="count-badge">{actas.length}</span>
        </h2>
        <nav aria-label="Seleccionar acta">
          {actas.map((acta) => (
            <button
              type="button"
              className={selected.id_acta === acta.id_acta ? "selected" : ""}
              key={acta.id_acta}
              onClick={() => select(acta.id_acta)}
              aria-pressed={selected.id_acta === acta.id_acta}
            >
              <span className="certificate-symbol" aria-hidden="true">
                ▤
              </span>
              <span>
                <strong>
                  {acta.resultado === "ADJUDICADA"
                    ? "Adjudicación"
                    : "Subasta desierta"}
                </strong>
                <small>
                  {new Date(acta.fecha_emision).toLocaleDateString("es-EC")} ·{" "}
                  {acta.id_acta.slice(0, 8).toUpperCase()}
                </small>
              </span>
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </nav>
      </aside>
      <AnimatedView
        key={selected.id_acta}
        className="panel certificate-preview"
      >
        <div className="document-toolbar">
          <span>
            <Icon name="shield" size={18} /> Registro de adjudicación
          </span>
          <span className="count-badge">PDF</span>
        </div>
        <div className="certificate-document">
          <div className="certificate-masthead">
            <span className="brand">
              <Icon name="box" size={24} /> Bid3D
            </span>
            <span>REGISTRO DE SUBASTA</span>
          </div>
          <span className="eyebrow">DOCUMENTO INFORMATIVO</span>
          <h2>
            {selected.resultado === "ADJUDICADA"
              ? "Acta de adjudicación"
              : "Acta de subasta desierta"}
          </h2>
          <p className="muted">
            Emitida el{" "}
            {new Date(selected.fecha_emision).toLocaleString("es-EC")}
          </p>
          <dl className="document-fields">
            <div>
              <dt>Referencia del acta</dt>
              <dd>{selected.id_acta}</dd>
            </div>
            <div>
              <dt>Subasta</dt>
              <dd>{selected.id_subasta}</dd>
            </div>
            <div>
              <dt>Resultado</dt>
              <dd>
                <span className="status">{selected.resultado}</span>
              </dd>
            </div>
            <div>
              <dt>Monto adjudicado</dt>
              <dd className="document-amount">
                {selected.monto_final
                  ? money(selected.monto_final)
                  : "Sin ofertas"}
              </dd>
            </div>
          </dl>
          <div className="document-integrity">
            <strong>Huella registrada · SHA-256</strong>
            <code>{selected.huella_sha256}</code>
            <p>La integridad del PDF se comprueba al descargarlo.</p>
          </div>
          <p className="document-footnote">
            Resumen del registro. Consulta el PDF para ver el documento
            completo.
          </p>
        </div>
        <button disabled={busy} onClick={() => void download(selected.id_acta)}>
          {busy ? "Preparando documento…" : "Descargar PDF"}
          <span aria-hidden="true">↓</span>
        </button>
      </AnimatedView>
    </div>
  );
}
