"use client";

import { Field } from "../../../components/field";
import { Empty } from "../../../components/empty";

import { Model } from "../../catalogo";
import type { ValidationProps } from "../types/Validation";
import { useValidationActions } from "../hooks/use-validation-actions";
export default function Validation(props: ValidationProps) {
  const { bienes, busy } = props;
  const { validateBien } = useValidationActions(props);
  return (
    <div className="cards validation-grid">
      {bienes.map((b) => (
        <section className="panel" key={b.id_bien}>
          <h2>{b.nombre_articulo}</h2>
          <Model src={b.archivo_3d_glb} images={b.imagenes_2d} />
          <p>{b.ficha_tecnica}</p>
          <form onSubmit={(e) => validateBien(e, b)}>
            <label>
              Decisión
              <select name="estado_aprobacion">
                <option>APROBADO</option>
                <option>RECHAZADO</option>
              </select>
            </label>
            <Field
              label="Observaciones técnicas"
              name="observaciones_validacion"
              maxLength={255}
            />
            <button disabled={busy}>Guardar validación</button>
          </form>
        </section>
      ))}
      {!bienes.length && <Empty>No hay publicaciones pendientes</Empty>}
    </div>
  );
}
