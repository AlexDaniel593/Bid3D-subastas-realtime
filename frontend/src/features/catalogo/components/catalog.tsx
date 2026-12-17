"use client";
import type { Auction } from "../../subastas";
import type { Bien } from "../types";
import { money } from "../../../lib/format";
import { gateway } from "../../../lib/config";

import { Empty } from "../../../components/empty";

import type { CatalogProps } from "../types/Catalog";

export default function Catalog(props: CatalogProps) {
  const {
    search,
    setSearch,
    category,
    setCategory,
    bienes,
    onlyActive,
    setOnlyActive,
    profile,
    navigate,
    role,
    auctions,
    filtered,
    enter,
    run,
    setDetail,
    setView,
    loading,
  } = props;
  return (
    <>
      <div className="filters">
        <input
          aria-label="Buscar artículos"
          placeholder="Buscar una pieza…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Categoría"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Todas las categorías</option>
          {Array.from(
            new Set(bienes.map((b) => b.categoria).filter(Boolean)),
          ).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button
          className={onlyActive ? "" : "secondary"}
          onClick={() => setOnlyActive(!onlyActive)}
        >
          Solo activas {onlyActive ? "✓" : ""}
        </button>
      </div>
      {!profile && (
        <div className="alert">
          Explora los bienes aprobados.{" "}
          <button className="text-button" onClick={() => navigate("acceso")}>
            Inicia sesión para ver las subastas y participar →
          </button>
        </div>
      )}
      {profile &&
        role("LECTOR") &&
        !role("COMPRADOR", "PROVEEDOR", "ADMINISTRADOR") && (
          <div className="alert">
            Tu cuenta tiene acceso de lectura. Un administrador debe habilitar
            el rol Comprador o Proveedor.
          </div>
        )}
      <div className="cards">
        {(profile
          ? auctions.filter(
              (a) =>
                filtered.some((b) => b.id_bien === a.id_bien) &&
                (!onlyActive || a.estado_subasta === "ACTIVA"),
            )
          : filtered
        ).map((item: Auction | Bien) => {
          const a = item as Auction,
            b = profile
              ? bienes.find((b) => b.id_bien === a.id_bien)
              : (item as Bien);
          return (
            <article className="item" key={a.id_subasta || b?.id_bien}>
              <div className="item-art">
                <span className="badge">{b?.categoria || "Colección"}</span>
                {b?.imagenes_2d?.[0] ? (
                  <img
                    alt={item.nombre_articulo}
                    src={gateway + b.imagenes_2d[0]}
                  />
                ) : (
                  <span className="geometric">◇</span>
                )}
                <span className="art-label">EXPLORAR EN 3D ↗</span>
              </div>
              <div className="item-body">
                <div className="item-title">
                  <h2>{item.nombre_articulo}</h2>
                  <span
                    className={
                      "status " + (a.estado_subasta === "ACTIVA" ? "green" : "")
                    }
                  >
                    {a.estado_subasta || "APROBADO"}
                  </span>
                </div>
                <p className="excerpt">
                  {b?.ficha_tecnica ||
                    "Descubre los detalles de este artículo en su ficha."}
                </p>
                <div className="price-row">
                  <div>
                    <small>
                      {profile
                        ? "Oferta actual / precio base"
                        : "Precio sugerido"}
                    </small>
                    <strong>
                      {money(
                        a.monto_lider || a.precio_base || b?.precio_sugerido,
                      )}
                    </strong>
                  </div>
                  <span className="muted">
                    {profile
                      ? new Date(a.fecha_fin_programada).toLocaleDateString(
                          "es-EC",
                        )
                      : "Modelo 3D"}
                  </span>
                </div>
                <button
                  disabled={loading}
                  onClick={() =>
                    profile
                      ? void enter(a)
                      : void run(async () => {
                          setDetail(b!);
                          setView("bien");
                        })
                  }
                >
                  Ver {profile ? "subasta" : "bien"} <span>↗</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!loading && (profile ? !auctions.length : !filtered.length) && (
        <Empty>No hay artículos disponibles en esta página</Empty>
      )}
    </>
  );
}
