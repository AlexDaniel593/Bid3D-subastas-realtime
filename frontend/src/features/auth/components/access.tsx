"use client";

import { Field } from "../../../components/field";

import type { AccessProps } from "../types/Access";
import { useAccessActions } from "../hooks/use-access-actions";
import { Icon } from "../../../components/icon";
export default function Access(props: AccessProps) {
  const { auth, setAuth, busy } = props;
  const { submitCredentials, resendCode } = useAccessActions(props);
  return (
    <div className="auth-grid">
      <section className="auth-intro">
        <div className="auth-brandmark">
          <Icon name="box" size={28} />
          <span>Bid3D</span>
        </div>
        <span className="eyebrow">ENCUENTRA. PUJA. HAZLO TUYO.</span>
        <h1>
          Eso que buscas,
          <br />
          <em>puede ser tuyo.</em>
        </h1>
        <p>
          Explora artículos en 3D, compara sus detalles y vive la emoción de una
          subasta en tiempo real.
        </p>
        <div className="auth-art" aria-hidden="true">
          <span className="auth-art-ring" />
          <span className="auth-art-cube">
            <Icon name="box" size={90} />
          </span>
          <span className="auth-art-label">
            <Icon name="shield" size={18} /> Participación verificada
          </span>
        </div>
        <div className="access-details">
          <div>
            <b>01</b>
            <span>Examina el artículo en tres dimensiones.</span>
          </div>
          <div>
            <b>02</b>
            <span>Participa con saldo respaldado.</span>
          </div>
          <div>
            <b>03</b>
            <span>Consulta un resultado verificable.</span>
          </div>
        </div>
      </section>
      <section className="panel auth-panel">
        <span className="auth-form-kicker">
          <Icon name={auth === "verificar" ? "shield" : "users"} size={18} />
          {auth === "registro"
            ? "NUEVO PARTICIPANTE"
            : auth === "verificar"
              ? "VERIFICACIÓN DE CUENTA"
              : "ACCESO A TU CUENTA"}
        </span>
        <div className="tabs">
          {["login", "registro", "verificar"].map((v) => (
            <button
              className={auth === v ? "active" : ""}
              key={v}
              onClick={() => setAuth(v)}
            >
              {v === "login"
                ? "Ingresar"
                : v === "registro"
                  ? "Crear cuenta"
                  : "Verificar correo"}
            </button>
          ))}
        </div>
        <h2>
          {auth === "login"
            ? "Tu próxima oportunidad te espera"
            : auth === "registro"
              ? "Crea tu espacio en Bid3D"
              : "Confirma tu correo"}
        </h2>
        <p className="muted">
          {auth === "login"
            ? "Ingresa con tu nombre de usuario y contraseña."
            : auth === "registro"
              ? "Tu cuenta inicia con acceso de lectura. Un administrador habilita tu participación."
              : "Introduce el código de seis dígitos recibido tras registrarte."}
        </p>
        <form onSubmit={submitCredentials} key={auth}>
          {auth === "registro" && (
            <>
              <div className="two">
                <Field name="nombres" label="Nombres" maxLength={100} />
                <Field name="apellidos" label="Apellidos" maxLength={100} />
              </div>
              <Field
                name="identificacion"
                label="Identificación"
                maxLength={20}
              />
              <Field name="correo" label="Correo electrónico" type="email" />
              <Field
                name="telefono"
                label="Teléfono (opcional)"
                required={false}
              />
            </>
          )}
          <Field
            name="username"
            label="Nombre de usuario"
            autoComplete="username"
            minLength={4}
            maxLength={30}
          />
          {auth !== "verificar" ? (
            <Field
              name="password"
              label="Contraseña"
              type="password"
              minLength={auth === "registro" ? 10 : 1}
              maxLength={72}
              autoComplete={
                auth === "registro" ? "new-password" : "current-password"
              }
            />
          ) : (
            <Field
              name="codigo"
              label="Código de verificación"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
            />
          )}
          <button disabled={busy}>
            {busy
              ? "Procesando…"
              : auth === "login"
                ? "Ingresar a Bid 3D →"
                : auth === "registro"
                  ? "Crear cuenta"
                  : "Verificar correo"}
          </button>
        </form>
        {auth === "verificar" && (
          <form onSubmit={resendCode}>
            <Field label="Usuario para reenvío" name="username" />
            <button className="secondary" disabled={busy}>
              Reenviar código
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
