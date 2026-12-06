"use client";

import { useEffect, useState } from "react";
import { inventraApi } from "../../lib/api";
import type { Observation } from "../../lib/models";

export function usePrices(active: boolean, setError: (message: string) => void) {
  const [priceQuery, setPriceQuery] = useState("");
  const [observations, setObservations] = useState<Observation[]>([]);
  const refreshPrices = async () => {
    const data = await inventraApi.prices(priceQuery);
    setObservations(data.observations);
  };
  useEffect(() => {
    if (active) refreshPrices().catch((e) => setError(e.message));
  }, [active, priceQuery]);
  return { priceQuery, setPriceQuery, observations, refreshPrices };
}
