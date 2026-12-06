import type { Dashboard, ShareMode, Product, Suggestion, Observation, ReceiptDetail, Preview, Plan, PlanRequest, DecodeResponse } from "./models";

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, { cache: "no-store", ...init });
  if (response.status === 204) return undefined as T;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Não foi possível concluir a operação.");
  return data as T;
}

const jsonPost = (body: unknown): RequestInit => ({
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

// Endpoint paths and wire payloads belong here, not in screens or hooks.
export const inventraApi = {
  // QR capture keeps its diagnostic-aware response handling in the component.
  decodeQr: async (body: FormData) => {
    const response = await fetch("/api/qr/decode", { method: "POST", body });
    const result = (await response.json().catch(() => {
      throw new Error("Não foi possível acessar a API local. Verifique se ela está em execução.");
    })) as DecodeResponse;
    return { ok: response.ok, status: response.status, result };
  },
  dashboard: () => api<Dashboard>("/dashboard"),
  settings: () => api<{ share_mode: ShareMode }>("/settings"),
  products: (groupByCode: boolean) => api<{ products: Product[] }>(`/products?group_by_code=${groupByCode ? 1 : 0}`),
  replenishment: (groupByCode: boolean) => api<{ suggestions: Suggestion[] }>(`/replenishment?group_by_code=${groupByCode ? 1 : 0}`),
  prices: (query: string) => api<{ observations: Observation[] }>(`/prices?q=${encodeURIComponent(query)}`),
  receipt: (id: number) => api<ReceiptDetail>(`/receipts/${id}`),
  preview: (body: FormData) => api<{ receipt: Preview }>("/receipts/preview", { method: "POST", body }),
  importReceipt: (body: FormData) => api<{ id: number }>("/receipts", { method: "POST", body }),
  shareReceipt: (id: number, shared: boolean) => api<void>(`/receipts/${id}/sharing`, jsonPost({ shared })),
  deleteReceipt: (id: number) => api<void>(`/receipts/${id}`, { method: "DELETE" }),
  saveSettings: (mode: ShareMode) => api<void>("/settings", jsonPost({ share_mode: mode })),
  plan: (request: PlanRequest) => api<{ plan: Plan }>("/plan", jsonPost(request)),
  dismissSuggestion: (productKey: string, groupByCode: boolean) => api<void>("/replenishment/dismiss", jsonPost({ product_key: productKey, group_by_code: groupByCode })),
};
