"use client";
import { usePlatform } from "../hooks/use-platform";
import { MotionConfig } from "motion/react";
import { AnimatedView } from "../../../components/animated-view";
import { ContentSkeleton } from "../../../components/skeleton";
import { Feedback } from "../../../components/feedback";

import Access from "../../../features/auth/components/access";
import Catalog from "../../../features/catalogo/components/catalog";
import Detail from "../../../features/catalogo/components/detail";
import Room from "../../../features/subastas/components/room";
import Balance from "../../../features/saldo/components/balance";
import Certificates from "../../../features/actas/components/certificates";
import Notifications from "../../../features/notificaciones/components/notifications";
import Publications from "../../../features/catalogo/components/publications";
import Validation from "../../../features/catalogo/components/validation";
import Audit from "../../../features/auditoria/components/audit";
import Users from "../../../features/usuarios/components/users";

export default function Platform() {
  const {
    view,
    setView,
    auth,
    setAuth,
    error,
    setError,
    notice,
    setNotice,
    busy,
    loading,
    bienes,
    auctions,
    actas,
    notifications,
    audit,
    users,
    saldo,
    setSaldo,
    selected,
    setSelected,
    detail,
    setDetail,
    offers,
    search,
    setSearch,
    category,
    setCategory,
    onlyActive,
    setOnlyActive,
    offset,
    setOffset,
    connected,
    socket,
    pending,
    token,
    setToken,
    profile,
    setProfile,
    ready,
    role,
    logout,
    run,
    load,
    navigate,
    enter,
    transact,
    download,
    rows,
    menu,
    filtered,
    remaining,
    duration,
  } = usePlatform();
  if (!ready)
    return (
      <main>
        <ContentSkeleton variant="cards" />
      </main>
    );
  return (
    <MotionConfig reducedMotion="user">
      <Feedback
        error={error}
        notice={notice}
        busy={busy}
        clearError={setError}
        clearNotice={setNotice}
      />
      <a href="#main-content" className="skip-link">
        Saltar al contenido
      </a>
      <header className="platform-header">
        <button className="brand" onClick={() => navigate("catalogo")}>
          <span className="brand-icon">◇</span>Bid<span>3D</span>
          <span className="brand-caption">SUBASTAS EN TIEMPO REAL</span>
        </button>
        <nav aria-label="Secciones de la plataforma">
          {menu.map(([id, label]) => (
            <button
              key={id}
              className={view === id ? "current" : ""}
              aria-current={view === id ? "page" : undefined}
              onClick={() => navigate(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="account">
          {profile ? (
            <>
              <span className="account-avatar" aria-hidden="true">
                {profile.username.charAt(0).toUpperCase()}
              </span>
              <span
                title={`${profile.username} · ${profile.roles.join(" · ")}`}
              >
                {profile.username}
                <small>{profile.roles.join(" · ")}</small>
              </span>
              <button className="secondary" onClick={logout}>
                Salir
              </button>
            </>
          ) : (
            <button onClick={() => navigate("acceso")}>
              Ingresar <span>↗</span>
            </button>
          )}
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        <AnimatedView key={view}>
          {view === "acceso" ? (
            <Access
              auth={auth}
              setAuth={setAuth}
              run={run}
              setToken={setToken}
              setProfile={setProfile}
              navigate={navigate}
              setNotice={setNotice}
              busy={busy}
            />
          ) : (
            <>
              <div
                className={`page-heading ${view === "catalogo" ? "catalog-heading" : ""}`}
              >
                <div>
                  <span className="eyebrow">
                    BID 3D /{" "}
                    {view === "sala" ? "SUBASTA EN VIVO" : view.toUpperCase()}
                  </span>
                  <h1>
                    {
                      {
                        catalogo: "Catálogo de subastas",
                        saldo: "Mi saldo",
                        publicar: "Mis publicaciones",
                        validaciones: "Validación de bienes",
                        actas: "Actas de adjudicación",
                        avisos: "Notificaciones",
                        auditoria: "Auditoría de operaciones",
                        usuarios: "Usuarios y roles",
                        bien: detail?.nombre_articulo || "Detalle del bien",
                        sala: selected?.nombre_articulo,
                      }[view]
                    }
                  </h1>
                  <p className="muted">
                    {
                      {
                        catalogo:
                          "Consulta los bienes, revisa sus modelos 3D y participa en las subastas disponibles.",
                        saldo:
                          "Consulta tu disponibilidad y administra tus recargas simuladas.",
                        publicar:
                          "Gestiona tus artículos y prepara su próxima subasta.",
                        validaciones:
                          "Revisa el modelo y las condiciones del artículo antes de aprobarlo.",
                        actas:
                          "Consulta los resultados y descarga los documentos de tus subastas.",
                        avisos:
                          "Ofertas superadas, adjudicaciones y novedades de tus eventos.",
                        auditoria:
                          "Movimientos de saldo y registro cronológico de las operaciones.",
                        usuarios:
                          "Consulta los roles de cada participante y administra sus permisos.",
                        bien: "Examina el artículo y consulta sus condiciones antes de participar.",
                        sala: "Revisa el artículo y sigue las ofertas mientras la subasta está activa.",
                      }[view]
                    }
                  </p>
                </div>
                <button
                  className="secondary"
                  onClick={() => void load()}
                  disabled={loading || busy}
                >
                  ↻ Actualizar
                </button>
              </div>
              {loading && !["catalogo", "sala", "bien"].includes(view) ? (
                <ContentSkeleton
                  variant={
                    ["publicar", "saldo", "usuarios"].includes(view)
                      ? "form"
                      : view === "validaciones"
                        ? "cards"
                        : "list"
                  }
                />
              ) : (
                <>
                  {view === "catalogo" && (
                    <Catalog
                      search={search}
                      setSearch={setSearch}
                      category={category}
                      setCategory={setCategory}
                      bienes={bienes}
                      onlyActive={onlyActive}
                      setOnlyActive={setOnlyActive}
                      profile={profile}
                      navigate={navigate}
                      role={role}
                      auctions={auctions}
                      filtered={filtered}
                      enter={enter}
                      run={run}
                      setDetail={setDetail}
                      setView={setView}
                      loading={loading}
                    />
                  )}
                  {view === "bien" && detail && (
                    <Detail detail={detail} navigate={navigate} />
                  )}
                  {view === "sala" && selected && (
                    <Room
                      navigate={navigate}
                      detail={detail}
                      selected={selected}
                      duration={duration}
                      remaining={remaining}
                      connected={connected}
                      offers={offers}
                      profile={profile}
                      run={run}
                      pending={pending}
                      socket={socket}
                      setSelected={setSelected}
                      setNotice={setNotice}
                      busy={busy}
                      role={role}
                    />
                  )}
                  {view === "saldo" && (
                    <Balance
                      saldo={saldo}
                      run={run}
                      transact={transact}
                      setSaldo={setSaldo}
                      setNotice={setNotice}
                      busy={busy}
                    />
                  )}
                  {view === "actas" && (
                    <Certificates
                      actas={actas}
                      busy={busy}
                      download={download}
                    />
                  )}
                  {view === "avisos" && (
                    <Notifications notifications={notifications} />
                  )}
                  {view === "publicar" && (
                    <Publications
                      setError={setError}
                      run={run}
                      token={token}
                      load={load}
                      setNotice={setNotice}
                      busy={busy}
                      bienes={bienes}
                    />
                  )}
                  {view === "validaciones" && (
                    <Validation
                      bienes={bienes}
                      run={run}
                      token={token}
                      load={load}
                      setNotice={setNotice}
                      busy={busy}
                    />
                  )}
                  {view === "auditoria" && <Audit audit={audit} />}
                  {view === "usuarios" && (
                    <Users
                      load={load}
                      users={users}
                      run={run}
                      token={token}
                      setNotice={setNotice}
                      busy={busy}
                    />
                  )}
                </>
              )}
              {profile &&
                ["catalogo", "actas", "avisos", "auditoria"].includes(view) && (
                  <div className="pagination">
                    <button
                      className="secondary"
                      disabled={offset === 0 || loading}
                      onClick={() => setOffset(Math.max(0, offset - 100))}
                    >
                      ← Anterior
                    </button>
                    <span>Página {offset / 100 + 1}</span>
                    <button
                      className="secondary"
                      disabled={
                        loading ||
                        (view === "catalogo" ? auctions.length : rows.length) <
                          100
                      }
                      onClick={() => setOffset(offset + 100)}
                    >
                      Siguiente →
                    </button>
                  </div>
                )}
            </>
          )}
        </AnimatedView>
      </main>
      <footer>
        <span className="brand">◇ Bid3D</span>
        <span>Subastas en tiempo real · Catálogo interactivo 3D</span>
        <span>ESPE · Proyecto académico</span>
      </footer>
    </MotionConfig>
  );
}
