"use client";

import { Model } from "../../catalogo";
import type { DetailProps } from "../types/Detail";
import { money } from "../../../lib/format";

export default function Detail(props: DetailProps) {
  const { detail, navigate } = props;
  if (!detail) return null;
  return (
    <section className="detail-layout">
      <div>
        <button
          type="button"
          className="text-button"
          onClick={() => navigate("catalogo")}
        >
          ← Volver al catálogo
        </button>
        <Model src={detail.archivo_3d_glb} images={detail.imagenes_2d} />
      </div>
      <div className="panel detail-summary">
        <span className="eyebrow">{detail.categoria || "CATÁLOGO"}</span>
        <h2>{detail.nombre_articulo}</h2>
        <p>
          {detail.ficha_tecnica ||
            "Consulta los detalles del bien antes de participar."}
        </p>
        <div className="detail-price">
          <small>Precio sugerido</small>
          <strong>{money(detail.precio_sugerido)}</strong>
        </div>
        <p className="muted">
          Inicia sesión para consultar las subastas de este artículo y
          participar con tu cuenta.
        </p>
        <button onClick={() => navigate("acceso")}>
          Ingresar para participar →
        </button>
      </div>
    </section>
  );
}
