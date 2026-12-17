"use client";
import { money } from "../../../lib/format";

import { Field } from "../../../components/field";

import type { BalanceProps } from "../types/Balance";
import { useBalanceActions } from "../hooks/use-balance-actions";
export default function Balance(props: BalanceProps) {
  const { saldo, busy } = props;
  const { rechargeBalance } = useBalanceActions(props);
  return (
    <>
      <div className="stats">
        {[
          ["Disponible", saldo?.monto_disponible],
          ["Retenido", saldo?.monto_retenido],
          [
            "Total",
            Number(saldo?.monto_disponible || 0) +
              Number(saldo?.monto_retenido || 0),
          ],
        ].map(([label, value]) => (
          <div className="panel stat" key={label}>
            <small>{label}</small>
            <strong>{money(value)}</strong>
          </div>
        ))}
      </div>
      <section className="panel narrow">
        <h2>Recargar saldo</h2>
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
          />
          <button disabled={busy}>Confirmar recarga</button>
        </form>
      </section>
    </>
  );
}
