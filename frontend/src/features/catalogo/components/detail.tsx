"use client";

import { Model } from "../../catalogo";
import type { DetailProps } from "../types/Detail";

export default function Detail(props: DetailProps) {
  const { detail, navigate } = props;
  if (!detail) return null;
  return (
    <section className="panel">
      <h2>{detail.nombre_articulo}</h2>
      <Model src={detail.archivo_3d_glb} images={detail.imagenes_2d} />
      <p>{detail.ficha_tecnica}</p>
      <button onClick={() => navigate("acceso")}>
        Ingresar para participar →
      </button>
    </section>
  );
}
