"use client";

import { useEffect, useRef, useState } from "react";
import { inventraApi } from "../../lib/api";
import type { Dashboard, ShareMode, Product, Suggestion } from "../../lib/models";

export function useCatalog(setError: (message: string) => void, setNotice: (message: string) => void, resetPlanning: () => void) {
  const [dashboard, setDashboard] = useState<Dashboard>({ receipts: [], months: [], available_store_count: 0 });
  const [shareMode, setShareMode] = useState<ShareMode>("ask");
  const [savingSettings, setSavingSettings] = useState(false);
  const settingsWritePending = useRef(false);
  const [share, setShare] = useState(false);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [groupByCode, setGroupByCode] = useState(true);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  const refresh = async () => {
    const [data, settings, catalog, refill] = await Promise.all([
      inventraApi.dashboard(),
      inventraApi.settings(),
      inventraApi.products(groupByCode),
      inventraApi.replenishment(groupByCode),
    ]);
    setDashboard(data);
    setShareMode(settings.share_mode);
    setProducts(catalog.products);
    setSuggestions(refill.suggestions);
    setShare(settings.share_mode === "always");
  };

  useEffect(() => {
    refresh().catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  const saveSettings = async (mode: typeof shareMode) => {
    if (settingsWritePending.current) return;
    settingsWritePending.current = true;
    setSavingSettings(true);
    setError("");
    setNotice("");
    try {
      await inventraApi.saveSettings(mode);
      setShareMode(mode); setShare(mode === "always");
      setNotice("Preferência salva para as próximas notas.");
    } catch (e) { setError((e as Error).message); }
    finally {
      settingsWritePending.current = false;
      setSavingSettings(false);
    }
  };

  const dismissSuggestion = async (productKey: string) => {
    try {
      await inventraApi.dismissSuggestion(productKey, groupByCode);
      setSuggestions((current) => current.filter((item) => item.product_key !== productKey));
    } catch (e) { setError((e as Error).message); }
  };

  const changeGrouping = async (enabled: boolean) => {
    setError("");
    try {
      const [catalog, refill] = await Promise.all([
        inventraApi.products(enabled),
        inventraApi.replenishment(enabled),
      ]);
      setProducts(catalog.products);
      setSuggestions(refill.suggestions);
      resetPlanning();
      setGroupByCode(enabled);
    } catch (e) { setError((e as Error).message); }
  };

  return { dashboard, shareMode, savingSettings, share, setShare, loading, products, groupByCode, suggestions, refresh, saveSettings, dismissSuggestion, changeGrouping };
}
