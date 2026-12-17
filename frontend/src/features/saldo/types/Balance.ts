import type { Dispatch, SetStateAction } from "react";
import type { Recarga, Saldo } from "../../saldo";

export interface BalanceProps {
  saldo: Saldo | null;
  run: (fn: () => Promise<void>) => Promise<void>;
  transact: (monto: string) => Promise<Recarga>;
  setSaldo: Dispatch<SetStateAction<Saldo | null>>;
  setNotice: Dispatch<SetStateAction<string>>;
  busy: boolean;
}
