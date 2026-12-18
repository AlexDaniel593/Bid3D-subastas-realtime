"use client";
import { createElement, useEffect, useState } from "react";
import { gateway } from "../../../lib/config";
import { Skeleton } from "../../../components/skeleton";
export default function Model({
  src,
  images = [],
}: {
  src: string;
  images?: string[];
}) {
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [photo, setPhoto] = useState(false);
  useEffect(() => {
    import("@google/model-viewer")
      .then(() => setReady(true))
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    setFailed(false);
    setPhoto(false);
  }, [src]);
  const url = src.startsWith("/") ? gateway + src : src;
  return (
    <div className="model">
      <span className="model-badge">VISTA INTERACTIVA · 3D</span>
      {photo || failed ? (
        images.length ? (
          <img
            src={gateway + images[0]}
            alt="Imagen de respaldo del artículo"
          />
        ) : (
          <p>Vista 3D no disponible. Consulta la ficha del bien.</p>
        )
      ) : ready ? (
        createElement("model-viewer", {
          key: url,
          src: url,
          "camera-controls": true,
          "auto-rotate": true,
          "shadow-intensity": "1",
          alt: "Modelo tridimensional del artículo",
          style: { width: "100%", height: "100%" },
          onError: () => setFailed(true),
        })
      ) : (
        <div className="model-loading" role="status">
          <Skeleton className="model-loading-shape" />
          <span>Cargando visor 3D…</span>
        </div>
      )}
      <div className="model-tools">
        <span>Arrastra para rotar · Desliza para acercar</span>
        {images.length > 0 && (
          <button className="secondary" onClick={() => setPhoto(!photo)}>
            {photo ? "Ver 3D" : "Ver fotografía"}
          </button>
        )}
      </div>
    </div>
  );
}
