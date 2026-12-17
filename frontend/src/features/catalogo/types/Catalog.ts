import type { Dispatch, SetStateAction } from "react";
import type { Profile } from "../../auth";
import type { Bien } from "../../catalogo";
import type { Auction } from "../../subastas";

export interface CatalogProps {
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  category: string;
  setCategory: Dispatch<SetStateAction<string>>;
  bienes: Bien[];
  onlyActive: boolean;
  setOnlyActive: Dispatch<SetStateAction<boolean>>;
  profile: Profile | null;
  navigate: (next: string) => void;
  role: (...names: string[]) => boolean;
  auctions: Auction[];
  filtered: Bien[];
  enter: (a: Auction) => Promise<void>;
  run: (fn: () => Promise<void>) => Promise<void>;
  setDetail: Dispatch<SetStateAction<Bien | null>>;
  setView: Dispatch<SetStateAction<string>>;
  loading: boolean;
}
