export type Receipt = {
  id: number;
  store: string;
  issued_at: string;
  total: string;
  approx_tax: string | null;
  shared: number;
  item_count: number;
};
export type Month = {
  month: string;
  spend: string;
  tax: string;
  count: number;
  tax_count: number;
};
export type Dashboard = {
  receipts: Receipt[];
  months: Month[];
  available_store_count: number;
};
export type Item = {
  name: string;
  code?: string | null;
  quantity: string;
  unit: string;
  unit_price: string;
  amount: string;
};
export type Preview = {
  store: string;
  issued_at: string;
  total: string;
  discount: string;
  approx_tax: string | null;
  items: Item[];
};
export type Product = {
  product_key: string;
  name: string;
  code: string | null;
  unit: string;
  quantity: string;
  last_seen: string;
};
export type Suggestion = {
  product_key: string;
  name: string;
  last_bought: string;
  typical_days: number;
  estimated_next: string;
};
export type Observation = {
  name: string;
  unit: string;
  unit_price: string;
  store: string;
  issued_at: string;
};
export type PlanItem = {
  name: string;
  quantity: string;
  amount: string;
  observed_at: string;
};
export type Plan = {
  stores: Record<string, PlanItem[]>;
  missing: string[];
  total: string;
  single_store_total: string | null;
  coverage: number;
  count: number;
} | null;
export type ShareMode = "ask" | "always" | "never";
export type ReceiptDetail = {
  receipt: Receipt;
  items: Item[];
};
export type PlanRequest = {
  products: string[];
  quantities: Record<string, string>;
  max_stores: number;
  group_by_code: boolean;
};
export type PublicProduct = {
  name: string;
  unit: string;
  slug: string;
  observation_count: number;
  store_count: number;
  last_seen: string;
};
export type PublicProductDetail = {
  name: string;
  unit: string;
  observation_count: number;
  receipt_count: number;
  store_count: number;
  observations: { store: string; issued_at: string; unit_price: string }[];
};
export type DecodeResponse = {
  url?: string;
  error?: string;
  reason?: string;
  id?: string;
};
