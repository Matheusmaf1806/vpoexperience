import type { Category, Currency } from "@/server/db/schema";
import { createHousesMock, HOUSES_MVH } from "./mock/lodging";
import { createMvhFromEnv } from "./mvh/adapter";
import { SupplierError, type SupplierAdapter } from "./types";

/** `ref` = apelido neutro usado nas URLs e formulários da loja (nunca mostrar o nome do fornecedor ao cliente). */
export type SupplierMeta = { code: string; ref: string; name: string; category: Category; defaultCurrency: Currency; notes: string };

/** VPO Experience vende só casas, todas da Master Vacation Home (API de parceiros api.mastervh.one). */
export const SUPPLIERS: SupplierMeta[] = [
  { code: "MASTER_VACATION_HOME", ref: "c1", name: "Master Vacation Home", category: "HOUSES", defaultCurrency: "USD", notes: "Casas de temporada em Orlando" },
];

let adapters: Map<string, SupplierAdapter> | null = null;

/** SUPPLIERS_MODE=mock força o catálogo simulado em tudo (desenvolvimento/testes). */
export function suppliersMode(): "mock" | "auto" {
  return process.env.SUPPLIERS_MODE?.trim().toLowerCase() === "mock" ? "mock" : "auto";
}

function build(): Map<string, SupplierAdapter> {
  // Produção (auto): só com a API real configurada; a loja nunca mostra casa simulada.
  // O catálogo simulado existe só com SUPPLIERS_MODE=mock (desenvolvimento e testes).
  if (suppliersMode() === "auto") {
    const live = [createMvhFromEnv()].filter((a): a is NonNullable<typeof a> => !!a);
    return new Map(live.map((a) => [a.code, a as SupplierAdapter]));
  }
  const list: SupplierAdapter[] = [createHousesMock({ code: "MASTER_VACATION_HOME", name: "Master Vacation Home", currency: "USD", catalog: HOUSES_MVH })];
  return new Map(list.map((a) => [a.code, a]));
}

/** Somente testes: refaz o registro (ex.: depois de mudar variáveis de ambiente). */
export function resetAdapters() {
  adapters = null;
}

export function isLiveSupplier(code: string): boolean {
  adapters ??= build();
  return adapters.get(code)?.live === true;
}

/** Situação de cada fornecedor (Painel VPO / diagnóstico). */
export function supplierModes(): { code: string; name: string; category: Category; mode: "live" | "mock" | "hidden" }[] {
  adapters ??= build();
  return SUPPLIERS.map((s) => {
    const a = adapters!.get(s.code);
    return { code: s.code, name: s.name, category: s.category, mode: !a ? "hidden" : a.live ? "live" : "mock" };
  });
}

export function allAdapters(): SupplierAdapter[] {
  adapters ??= build();
  return [...adapters.values()];
}

export function getAdapter(code: string): SupplierAdapter {
  adapters ??= build();
  const a = adapters.get(code);
  if (!a) {
    // Fornecedor conhecido mas sem API real configurada (fora da loja).
    if (SUPPLIERS.some((s) => s.code === code)) throw new SupplierError("Este fornecedor não está disponível no momento");
    throw new Error(`Fornecedor desconhecido: ${code}`);
  }
  return a;
}

export function adaptersFor(category: Category, activeCodes?: Set<string>): SupplierAdapter[] {
  return allAdapters().filter((a) => a.category === category && (!activeCodes || activeCodes.has(a.code)));
}
