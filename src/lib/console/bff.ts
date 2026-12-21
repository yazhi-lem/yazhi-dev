import "server-only";
import { NextResponse } from "next/server";

export interface ShapedHealthService {
  name: string;
  status: string;
  latencyMs: number | null;
}

export interface ShapedHealth {
  status: string;
  version: string | null;
  region: string | null;
  uptimeSeconds: number | null;
  services: ShapedHealthService[];
}

export interface ShapedCatalogService {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  status: string | null;
  models: string[];
}

export function unauthorizedResponse(): NextResponse {
  return NextResponse.json(
    { error: "Authentication required." },
    { status: 401, headers: { "Cache-Control": "no-store" } }
  );
}

/** Build upstream portal headers, forwarding the Circle bearer token when present. */
export function portalHeaders(
  token: string | null,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Whitelist safe, non-sensitive health fields from yazhi-api /api/portal/health. */
export function shapeHealthPayload(raw: unknown): ShapedHealth {
  const obj = asRecord(raw) ?? {};
  const rawServices = Array.isArray(obj.services) ? obj.services : [];
  const services: ShapedHealthService[] = [];
  for (const item of rawServices) {
    const entry = asRecord(item);
    if (!entry) continue;
    const name = asString(entry.name) ?? asString(entry.id);
    if (!name) continue;
    services.push({
      name,
      status: asString(entry.status) ?? "unknown",
      latencyMs: asNumber(entry.latencyMs),
    });
  }
  return {
    status: asString(obj.status) ?? "unknown",
    version: asString(obj.version),
    region: asString(obj.region),
    uptimeSeconds: asNumber(obj.uptimeSeconds),
    services,
  };
}

/** Whitelist safe catalog fields from yazhi-api /api/portal/catalog. */
export function shapeCatalogServices(raw: unknown): ShapedCatalogService[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(asRecord(raw)?.services)
      ? (asRecord(raw)?.services as unknown[])
      : [];
  const out: ShapedCatalogService[] = [];
  for (const item of list) {
    const entry = asRecord(item);
    if (!entry) continue;
    const id = asString(entry.id);
    const name = asString(entry.name);
    if (!id || !name) continue;
    const rawModels = Array.isArray(entry.models) ? entry.models : [];
    const models = rawModels
      .map((m) => (typeof m === "string" ? m : asString(asRecord(m)?.id)))
      .filter((m): m is string => Boolean(m));
    out.push({
      id,
      name,
      description: asString(entry.description),
      category: asString(entry.category),
      status: asString(entry.status),
      models,
    });
  }
  return out;
}
