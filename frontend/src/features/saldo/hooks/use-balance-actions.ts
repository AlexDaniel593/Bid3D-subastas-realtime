"use client";
import type { FormEvent } from "react";
import { useState } from "react";

import { fields } from "../../../lib/forms";
import type { BalanceProps } from "../types/Balance";
export function useBalanceActions({
  saldo,
  run,
  transact,
  setSaldo,
  setNotice,
}: BalanceProps) {
  const [amount, setAmount] = useState("");
  const rechargeBalance: (e: FormEvent<HTMLFormElement>) => void = (e) => {
    e.preventDefault();
    const d = fields(e);
    void run(async () => {
      const r = await transact(d.monto);
      setSaldo(r.saldo);
      setNotice(
        `Recarga registrada. Comprobante: ${r.comprobante.id_auditoria}`,
      );
    });
  };
  return { rechargeBalance, amount, setAmount };
}
