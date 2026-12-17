import type { Dispatch, RefObject, SetStateAction } from "react";

import type { Socket } from "socket.io-client";
import type { Profile } from "../../auth";
import type { Bien } from "../../catalogo";
import type { Auction, Oferta } from "../../subastas";

export interface RoomProps {
  navigate: (next: string) => void;
  detail: Bien | null;
  selected: Auction | null;
  duration: (ms: number) => string;
  remaining: number;
  connected: boolean;
  offers: Oferta[];
  profile: Profile | null;
  run: (fn: () => Promise<void>) => Promise<void>;
  pending: RefObject<Record<string, string>>;
  socket: RefObject<Socket | null>;
  setSelected: Dispatch<SetStateAction<Auction | null>>;
  setNotice: Dispatch<SetStateAction<string>>;
  busy: boolean;
  role: (...names: string[]) => boolean;
}
