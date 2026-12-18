"use client";
import { money } from "../../../lib/format";

import { Field } from "../../../components/field";
import { Empty } from "../../../components/empty";
import { Icon } from "../../../components/icon";

import type { BalanceProps } from "../types/Balance";
import { useBalanceActions } from "../hooks/use-balance-actions";
export default function Balance(props: BalanceProps) {
  const { saldo, busy } = props;
  const { rechargeBalance, amount, setAmount } = useBalanceActions(props);
  if (!saldo)
    return (
      <Empty>
        No se pudo consultar tu saldo. Pulsa Actualizar para volver a
        intentarlo.
      </Empty>
    );
  return (
    <>
      <div className="wallet-overview">
        <section className="wallet-card">
          <div className="wallet-card-top">
            <span>
              <Icon name="wallet" size={20} />
              MI SALDO
            </span>
            <span className="wallet-currency">USD</span>
          </div>
          <span className="wallet-label">Disponible para ofertar</span>
          <strong>{money(saldo.monto_disponible)}</strong>
          <div className="wallet-card-footer">
            <Icon name="shield" size={17} />
            Saldo disponible en tu cuenta
          </div>
        </section>
        <div className="wallet-summary">
          <div>
            <span className="wallet-summary-icon">
              <Icon name="clock" />
            </span>
            <div>
              <span>Retenido en ofertas</span>
              <strong>{money(saldo.monto_retenido)}</strong>
            </div>
          </div>
          <div>
            <span className="wallet-summary-icon">
              <Icon name="wallet" />
            </span>
            <div>
              <span>Saldo total</span>
              <strong>
                {money(
                  Number(saldo.monto_disponible) + Number(saldo.monto_retenido),
                )}
              </strong>
            </div>
          </div>
          <p>Los importes retenidos respaldan tus ofertas líderes.</p>
        </div>
      </div>
      <div className="balance-layout">
        <section className="panel recharge-panel">
          <span className="eyebrow">NO DEJES PASAR TU PRÓXIMO HALLAZGO</span>
          <h2>Prepara tu próxima puja</h2>
          <p className="muted">
            Recarga simulada. No se realizan pagos bancarios.
          </p>
          <form onSubmit={rechargeBalance}>
            <Field
              label="Monto a recargar (USD)"
              name="monto"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
            <div className="quick-amounts" aria-label="Montos sugeridos">
              {[20, 50, 100].map((value) => (
                <button
                  type="button"
                  key={value}
                  className="secondary"
                  aria-pressed={amount === String(value)}
                  onClick={() => setAmount(String(value))}
                  disabled={busy}
                >
                  ${value}
                </button>
              ))}
            </div>
            <button disabled={busy}>Confirmar recarga</button>
          </form>
        </section>
        <aside className="panel balance-guide">
          <span className="eyebrow">TU SALDO, PASO A PASO</span>
          <h2>Todo listo para participar</h2>
          <ol>
            <li>
              <span>01</span>
              <div>
                <h3>Recarga tu saldo</h3>
                <p>Elige un monto y confirma la recarga simulada.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <h3>Haz tu oferta</h3>
                <p>El importe se retiene mientras tu oferta sea la líder.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <h3>Consulta el resultado</h3>
                <p>
                  Si te superan, la retención se libera. Al ganar, el monto se
                  descuenta.
                </p>
              </div>
            </li>
          </ol>
          <p className="hint">
            Las recargas de esta plataforma son simuladas. No se procesan pagos
            bancarios.
          </p>
        </aside>
      </div>
    </>
  );
}
