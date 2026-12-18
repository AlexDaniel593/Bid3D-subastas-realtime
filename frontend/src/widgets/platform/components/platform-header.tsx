"use client";
import { Icon } from "../../../components/icon";
import { CdnSymbol } from "../../../components/cdn-symbol";
import type { IconName } from "../../../components/icon";
import type { Profile } from "../../../features/auth";

const icons: Record<string, IconName> = {
  catalogo: "grid",
  saldo: "wallet",
  actas: "file",
  avisos: "bell",
  publicar: "box",
  validaciones: "shield",
  auditoria: "clock",
  usuarios: "users",
};
export function PlatformHeader({
  menu,
  view,
  profile,
  navigate,
  logout,
  onLogin,
  onRegister,
}: {
  menu: string[][];
  view: string;
  profile: Profile | null;
  navigate: (view: string) => void;
  logout: () => void;
  onLogin: () => void;
  onRegister: () => void;
}) {
  const seller = !!profile?.roles.includes("PROVEEDOR");
  const buyer = !!profile?.roles.includes("COMPRADOR");
  return (
    <>
      <header className="platform-header">
        <div className="header-inner">
          <button
            className="brand"
            aria-label="Bid3D · Ir al catálogo"
            onClick={() => navigate("catalogo")}
          >
            <span className="brand-icon">
              <CdnSymbol size={24} />
            </span>
            Bid<span>3D</span>
            <span className="brand-dot" />
          </button>
          <div className="header-context">
            {profile ? "TU ESPACIO BID3D" : "Subastas en tiempo real"}
          </div>
          <div className="account">
            {profile ? (
              <>
                <button
                  className="header-notifications"
                  aria-label="Ver notificaciones"
                  onClick={() => navigate("avisos")}
                >
                  <Icon name="bell" size={20} />
                </button>
                <span className="account-avatar" aria-hidden="true">
                  {profile.username.charAt(0).toUpperCase()}
                </span>
                <span
                  className="account-identity"
                  title={`${profile.username} · ${profile.roles.join(" · ")}`}
                >
                  <strong>{profile.username}</strong>
                  <small>{profile.roles.join(" · ")}</small>
                </span>
                <button
                  className="logout-button"
                  aria-label="Cerrar sesión"
                  onClick={logout}
                >
                  <Icon name="logout" size={18} />
                </button>
              </>
            ) : (
              <>
                <button className="register-button" onClick={onRegister}>
                  Crear cuenta
                </button>
                <button className="login-button" onClick={onLogin}>
                  <Icon name="users" size={18} />
                  Iniciar sesión
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      {profile && (
        <aside className="platform-sidebar">
          <div className="sidebar-caption">MI CUENTA</div>
          <nav aria-label="Secciones de la plataforma">
            {menu.map(([id, label]) => (
              <button
                key={id}
                className={view === id ? "current" : ""}
                aria-current={view === id ? "page" : undefined}
                onClick={() => navigate(id)}
              >
                <Icon name={icons[id] ?? "grid"} size={20} />
                <span>{label}</span>
                {view === id && <span className="nav-active-dot" />}
              </button>
            ))}
          </nav>
          {(seller || buyer) && (
            <div className="sidebar-action">
              <span className="sidebar-action-icon">
                <CdnSymbol size={30} />
              </span>
              <h2>
                {seller
                  ? "Dale una nueva vida a tus artículos."
                  : "Tu próxima oportunidad empieza aquí."}
              </h2>
              <button onClick={() => navigate(seller ? "publicar" : "saldo")}>
                {seller ? "Publicar un artículo" : "Preparar mi saldo"}
                <Icon name="arrow" size={16} />
              </button>
            </div>
          )}
          <div className="sidebar-footnote">
            <Icon name="shield" size={17} />
            <span>Tu cuenta, tu participación.</span>
          </div>
        </aside>
      )}
    </>
  );
}
