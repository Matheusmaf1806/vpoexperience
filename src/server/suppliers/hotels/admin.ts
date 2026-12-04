/** Situação da integração real (Master Vacation Home): Painel VPO e /api/health. Nunca expõe credenciais. */
import { addDays, todayLocal } from "@/lib/tz";
import { MVH_CODE, createMvhFromEnv } from "../mvh/adapter";
import { mvhConfig, mvhMissing } from "../mvh/client";
import { isLiveSupplier, suppliersMode } from "../registry";
import { SupplierError } from "../types";

export type HotelIntegration = {
  code: string;
  name: string;
  category: "HOUSES";
  configured: boolean;
  live: boolean;
  environment: string | null;
  missing: string[];
  /** Nomes das variáveis do fornecedor que a implantação enxerga (nunca os valores). */
  found?: string[];
  /** Casas não têm lista de destinos para sincronizar. */
  destinations: null;
  destinationsUpdatedAt: null;
};

export async function hotelIntegrations(): Promise<HotelIntegration[]> {
  return [
    {
      code: MVH_CODE,
      name: "Master Vacation Home",
      category: "HOUSES",
      configured: !!mvhConfig(),
      live: isLiveSupplier(MVH_CODE),
      environment: (() => {
        const c = mvhConfig();
        if (!c) return null;
        const manual = createMvhFromEnv()?.manualIssue;
        return `${new URL(c.baseUrl).host} · ${c.sandbox ? "sandbox (reservas simuladas)" : "produção"} · ${manual ? "reserva manual" : "reserva pela API"}`;
      })(),
      missing: mvhMissing(),
      destinations: null,
      destinationsUpdatedAt: null,
    },
  ];
}

export async function testHotelIntegration(code: string): Promise<{ ok: boolean; message: string; ms: number }> {
  const t0 = Date.now();
  const done = (ok: boolean, message: string) => ({ ok, message, ms: Date.now() - t0 });
  try {
    if (code === MVH_CODE) {
      const a = createMvhFromEnv();
      if (!a) return done(false, `Faltam variáveis: ${mvhMissing().join(", ")}`);
      // regiões + casas ativas + casas livres daqui a ~45 dias: valida a chave e o endereço (somente leitura)
      const units = await a.client.get<{ count?: number }>("/api/v1/public/units", {}, { timeoutMs: 30_000 });
      const from = addDays(todayLocal(), 45);
      const free = await a.client.get<{ total?: number }>("/api/v1/public/availability", { from_date: from, to_date: addDays(from, 7), limit: 1 }, { timeoutMs: 30_000 });
      if (!units.count) return done(false, "A API respondeu, mas sem casas ativas (/units vazio)");
      const mode = a.manualIssue ? "reserva manual (MASTER_VACATION_HOME_MANUAL_ISSUE)" : "reserva pela API";
      const env = a.sandbox ? "chave SANDBOX: reservas simuladas, não venda com ela" : "chave de produção";
      return done(!a.sandbox || process.env.VERCEL_ENV !== "production", `Conectado à Master Vacation Home · ${units.count} casas ativas · ${free.total ?? "?"} livres em ${from.split("-").reverse().join("/")} (7 noites) · ${mode} · ${env}`);
    }
    return done(false, "Fornecedor sem integração real");
  } catch (e) {
    return done(false, e instanceof SupplierError ? e.message : `Erro: ${e instanceof Error ? e.message : String(e)}`);
  }
}

/** Casas não têm destinos para sincronizar (a busca é por região na própria API da Master). */
export async function syncHotelDestinations(_code: string): Promise<number> {
  throw new SupplierError("Fornecedor sem lista de destinos para sincronizar");
}

export function integrationsMode() {
  return suppliersMode();
}
