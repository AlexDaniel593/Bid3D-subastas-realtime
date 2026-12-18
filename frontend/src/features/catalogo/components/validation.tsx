"use client";
import { Field } from "../../../components/field";
import { Empty } from "../../../components/empty";
import { Icon } from "../../../components/icon";
import { money } from "../../../lib/format";
import { Model } from "../../catalogo";
import type { ValidationProps } from "../types/Validation";
import { useValidationActions } from "../hooks/use-validation-actions";
import { useValidationQueue } from "../hooks/use-validation-queue";

export default function Validation(props: ValidationProps) {
  const { bienes, busy } = props;
  const { validateBien } = useValidationActions(props);
  const { selected, select } = useValidationQueue(bienes);
  if (!selected)
    return (
      <section className="panel">
        <Empty>La bandeja de revisión está al día</Empty>
      </section>
    );
  return (
    <div className="validation-workspace">
      <aside className="panel validation-queue">
        <div className="section-row">
          <h2>Por revisar</h2>
          <span className="count-badge">{bienes.length}</span>
        </div>
        <div
          className="review-queue"
          role="group"
          aria-label="Seleccionar publicación para revisar"
        >
          {bienes.map((bien) => (
            <button
              type="button"
              key={bien.id_bien}
              aria-pressed={selected.id_bien === bien.id_bien}
              className={selected.id_bien === bien.id_bien ? "selected" : ""}
              onClick={() => select(bien.id_bien)}
              disabled={busy}
            >
              <span className="queue-icon">
                <Icon name="box" />
              </span>
              <span>
                <strong>{bien.nombre_articulo}</strong>
                <small>{bien.categoria || "Sin categoría"}</small>
              </span>
              <Icon name="arrow" size={16} />
            </button>
          ))}
        </div>
      </aside>
      <section
        className="panel review-detail"
        aria-label="Detalle de la publicación seleccionada"
      >
        <div className="section-row">
          <div>
            <span className="eyebrow">REVISIÓN TÉCNICA</span>
            <h2>{selected.nombre_articulo}</h2>
          </div>
          <span className="status">{selected.estado_aprobacion}</span>
        </div>
        <Model src={selected.archivo_3d_glb} images={selected.imagenes_2d} />
        <dl className="review-facts">
          <div>
            <dt>Categoría</dt>
            <dd>{selected.categoria || "Sin categoría"}</dd>
          </div>
          <div>
            <dt>Precio sugerido</dt>
            <dd>{money(selected.precio_sugerido)}</dd>
          </div>
        </dl>
        <h3>Descripción del artículo</h3>
        <p className="review-description">
          {selected.ficha_tecnica || "Sin descripción adicional."}
        </p>
        <form
          className="review-decision"
          key={selected.id_bien}
          onSubmit={(event) => validateBien(event, selected)}
        >
          <h3>Decisión de validación</h3>
          <div className="two">
            <label>
              Resultado
              <select name="estado_aprobacion" disabled={busy}>
                <option>APROBADO</option>
                <option>RECHAZADO</option>
              </select>
            </label>
            <Field
              label="Observaciones técnicas"
              name="observaciones_validacion"
              maxLength={255}
              disabled={busy}
            />
          </div>
          <button disabled={busy}>
            <Icon name="check" size={18} />
            {busy ? "Guardando…" : "Guardar validación"}
          </button>
        </form>
      </section>
    </div>
  );
}
