/** Domain types the three demo workspaces share with their UI kit. Kept out
    of the parked Bubble library so the workspaces own their own data shapes. */

export type Tone = "neutral" | "info" | "warn" | "risk" | "ok" | "accent";
export type UiLang = "ta" | "en" | "te";

export interface Source {
  id: string;
  title: string;
  locator: string;
  href?: string;
  excerpt?: string;
  verified?: boolean;
}

export interface Product {
  id: string;
  name: string;
  taName: string;
  unit: string;
  price: number;
  stock: "in" | "low" | "out";
}

export interface CartLine {
  product: Product;
  qty: number;
}

export interface UploadItem {
  id: string;
  name: string;
  size: number;
  status: "queued" | "reading" | "ready" | "rejected";
  note?: string;
}
