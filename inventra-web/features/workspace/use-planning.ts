"use client";

import { useRef, useState } from "react";
import { inventraApi } from "../../lib/api";
import type { Plan } from "../../lib/models";

export function usePlanning(groupByCode: boolean, deletePending: { current: boolean }, setError: (message: string) => void) {
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [maxStores, setMaxStores] = useState(1);
  const [plan, setPlan] = useState<Plan>(null);
  const [planAttempted, setPlanAttempted] = useState(false);
  const [planning, setPlanning] = useState(false);
  const planRequestVersion = useRef(0);
  const invalidate = () => {
    // Deletion starts invalidation before the API call, even if that call fails.
    planRequestVersion.current++;
    setPlanning(false);
  };
  const reset = () => {
    setSelectedProducts([]);
    setQuantities({});
    setPlan(null);
    setPlanAttempted(false);
  };

  const runPlan = async () => {
    if (deletePending.current) return;
    const version = ++planRequestVersion.current;
    setPlanning(true); setError("");
    try {
      const data = await inventraApi.plan({ products: selectedProducts, quantities, max_stores: maxStores, group_by_code: groupByCode });
      if (version !== planRequestVersion.current) return;
      setPlan(data.plan);
      setPlanAttempted(true);
    } catch (e) {
      if (version === planRequestVersion.current) setError((e as Error).message);
    }
    finally { if (version === planRequestVersion.current) setPlanning(false); }
  };

  return { selectedProducts, setSelectedProducts, quantities, setQuantities, maxStores, setMaxStores, plan, setPlan, planAttempted, setPlanAttempted, planning, runPlan, invalidate, reset };
}
