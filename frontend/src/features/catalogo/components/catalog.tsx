"use client";

import { motion } from "motion/react";
import { Empty } from "../../../components/empty";
import { ContentSkeleton } from "../../../components/skeleton";
import { gateway } from "../../../lib/config";
import { money } from "../../../lib/format";
import { useCatalogDirectory } from "../hooks/use-catalog-directory";
import type { CatalogProps } from "../types/Catalog";

export default function Catalog(props: CatalogProps) {
  const {
    search,
    setSearch,
    category,
    setCategory,
    onlyActive,
    setOnlyActive,
    profile,
    role,
    enter,
    run,
    setDetail,
    setView,
    loading,
  } = props;
  const { entries, categories, sort, changeSort, total } =
    useCatalogDirectory(props);
  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setOnlyActive(false);
  };
  return (
    <section className="marketplace" aria-label="Catálogo de artículos">
      <form
        className="market-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          document
            .getElementById("market-results")
            ?.scrollIntoView({ block: "start" });
        }}
      >
        <label className="market-mobile-category">
          <span className="sr-only">Categoría</span>
          <select
            aria-label="Categoría"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">Todas las categorías</option>
            {categories.map(({ name }) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="market-search-field">
          <span className="sr-only">Buscar artículos</span>
          <input
            type="search"
            aria-label="Buscar artículos"
            placeholder="Buscar en el catálogo de Bid3D"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <button type="submit">
          Buscar <span aria-hidden="true">⌕</span>
        </button>
      </form>
      {profile &&
        role("LECTOR") &&
        !role("COMPRADOR", "PROVEEDOR", "ADMINISTRADOR") && (
          <p className="market-account-note">
            Tu cuenta tiene acceso de lectura. Un administrador puede
            habilitarte como comprador o proveedor.
          </p>
        )}
      <div className="market-layout">
        <aside className="market-sidebar" aria-label="Filtros del catálogo">
          <h2>Categorías</h2>
          <div
            className="market-categories"
            role="group"
            aria-label="Filtrar por categoría"
          >
            <button
              type="button"
              className={!category ? "selected" : ""}
              aria-pressed={!category}
              onClick={() => setCategory("")}
            >
              Todas las categorías <span>{loading ? "—" : total}</span>
            </button>
            {categories.map(({ name, count }) => (
              <button
                key={name}
                type="button"
                className={category === name ? "selected" : ""}
                aria-pressed={category === name}
                onClick={() => setCategory(name)}
              >
                {name}
                <span>{count}</span>
              </button>
            ))}
          </div>
          {profile && (
            <div className="market-availability">
              <h2>Disponibilidad</h2>
              <label>
                <input
                  type="checkbox"
                  checked={onlyActive}
                  onChange={(event) => setOnlyActive(event.target.checked)}
                />
                Solo subastas activas
              </label>
            </div>
          )}
        </aside>
        <div className="market-content" id="market-results">
          <div className="market-results-bar">
            <div>
              <h2>Resultados</h2>
              <p role="status">
                {loading
                  ? "Consultando artículos…"
                  : `${entries.length} ${entries.length === 1 ? "resultado" : "resultados"} en esta página`}
                {search && (
                  <>
                    {" "}
                    para <strong>“{search}”</strong>
                  </>
                )}
              </p>
            </div>
            <label className="market-sort">
              Ordenar por
              <select
                value={sort}
                onChange={(event) => changeSort(event.target.value)}
              >
                <option value="original">Orden del catálogo</option>
                <option value="price-asc">Precio: menor a mayor</option>
                <option value="price-desc">Precio: mayor a menor</option>
                <option value="name">Nombre: A a Z</option>
              </select>
            </label>
          </div>
          <div className="market-applied-filters">
            {profile && (
              <label className="market-mobile-active">
                <input
                  type="checkbox"
                  checked={onlyActive}
                  onChange={(event) => setOnlyActive(event.target.checked)}
                />
                Solo activas
              </label>
            )}
            {category && (
              <button type="button" onClick={() => setCategory("")}>
                {category} <span aria-hidden="true">×</span>
                <span className="sr-only">Quitar categoría</span>
              </button>
            )}
            {(search || category || onlyActive) && (
              <button
                type="button"
                className="market-clear"
                onClick={clearFilters}
              >
                Limpiar filtros
              </button>
            )}
          </div>
          {loading ? (
            <ContentSkeleton variant="cards" />
          ) : (
            <>
              <div className="market-grid">
                {entries.map(({ bien, auction, price }, index) => {
                  const open = () =>
                    auction
                      ? void enter(auction)
                      : void run(async () => {
                          setDetail(bien);
                          setView("bien");
                        });
                  return (
                    <motion.article
                      className="market-product"
                      key={auction?.id_subasta || bien.id_bien}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{
                        duration: 0.2,
                        delay: Math.min(index, 5) * 0.025,
                      }}
                    >
                      <button
                        type="button"
                        className="market-product-image"
                        onClick={open}
                        aria-label={`Ver ${bien.nombre_articulo}`}
                      >
                        {bien.imagenes_2d?.[0] ? (
                          <img
                            src={gateway + bien.imagenes_2d[0]}
                            alt={bien.nombre_articulo}
                            loading="lazy"
                          />
                        ) : (
                          <span className="market-no-image">
                            <span aria-hidden="true">◇</span>Consultar modelo 3D
                          </span>
                        )}
                        <span className="market-model-label">Vista 3D</span>
                      </button>
                      <div className="market-product-info">
                        <div className="market-product-meta">
                          <span className="market-product-category">
                            {bien.categoria || "Artículo"}
                          </span>
                          <span
                            className={`market-state ${auction?.estado_subasta === "ACTIVA" ? "is-live" : ""}`}
                          >
                            {auction?.estado_subasta || bien.estado_aprobacion}
                          </span>
                        </div>
                        <h3>
                          <button type="button" onClick={open}>
                            {bien.nombre_articulo}
                          </button>
                        </h3>
                        {bien.ficha_tecnica && (
                          <p
                            className="market-product-description"
                            title={bien.ficha_tecnica}
                          >
                            {bien.ficha_tecnica}
                          </p>
                        )}
                        <div className="market-price">
                          <small>
                            {auction
                              ? Number(auction.monto_lider) > 0
                                ? "Oferta actual"
                                : "Precio base"
                              : "Precio sugerido"}
                          </small>
                          <strong>{money(price)}</strong>
                        </div>
                        {auction && (
                          <p className="market-closing">
                            Cierra:{" "}
                            <time dateTime={auction.fecha_fin_programada}>
                              {new Date(
                                auction.fecha_fin_programada,
                              ).toLocaleString("es-EC", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })}
                            </time>
                          </p>
                        )}
                        <button
                          type="button"
                          className="market-product-action"
                          onClick={open}
                        >
                          {auction ? "Ver subasta" : "Ver artículo"}
                          <span aria-hidden="true">→</span>
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
              {!entries.length && (
                <div className="market-empty">
                  <Empty>
                    No hay artículos que coincidan con estos filtros
                  </Empty>
                  {(search || category || onlyActive) && (
                    <button type="button" onClick={clearFilters}>
                      Ver todos los resultados
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
