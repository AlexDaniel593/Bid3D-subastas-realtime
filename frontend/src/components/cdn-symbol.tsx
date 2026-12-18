"use client";
import { useState } from "react";
import { Icon } from "./icon";
import { visualAssets } from "../lib/visual-assets";

export function CdnSymbol({ size = 25 }: { size?: number }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <span
      className="cdn-symbol"
      aria-hidden="true"
      style={{ width: size, height: size }}
    >
      {(!loaded || failed) && <Icon name="box" size={size} />}
      {!failed && (
        <img
          src={visualAssets.auctionIcon}
          width={size}
          height={size}
          alt=""
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{ opacity: loaded ? 1 : 0 }}
        />
      )}
    </span>
  );
}
