import { eq } from "drizzle-orm";
import type { Tx } from "@/server/db";
import { settings } from "@/server/db/schema";
import { SUGGESTED_RULES, type CancellationRules } from "@/lib/cancellation";

export type PlatformSettings = {
  /** Taxa embutida no parcelado (ex.: 9,68%). */
  installmentFeePct: string;
  /** Nº máximo de parcelas sem juros. */
  maxInstallments: number;
  /** Margem VPO usada quando não existe nenhuma regra cadastrada. */
  fallbackSubrinhoMarginPct: string;
  /** Margem do afiliado usada quando o afiliado não configurou nenhuma regra. */
  fallbackAffiliateMarginPct: string;
  /** Margem máxima que o afiliado pode configurar/alterar no checkout. */
  maxAffiliateMarginPct: string;
  /** Dias úteis para o repasse após o fechamento da quinzena. */
  payoutBusinessDays: number;
  /** Validade da cobrança Pix (minutos). */
  pixExpirationMinutes: number;
};

export const DEFAULT_SETTINGS: PlatformSettings = {
  installmentFeePct: "9.68",
  maxInstallments: 10,
  fallbackSubrinhoMarginPct: "4.5",
  // loja única: toda a margem é da VPO (camada "VPO"); a camada da loja fica em 0
  fallbackAffiliateMarginPct: "0",
  maxAffiliateMarginPct: "60",
  payoutBusinessDays: 5,
  pixExpirationMinutes: 30,
};

export async function getSettings(tx: Tx): Promise<PlatformSettings> {
  const rows = await tx.select().from(settings);
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) if (r.key in DEFAULT_SETTINGS) out[r.key] = r.value;
  // Garante os tipos (o jsonb pode devolver "9.68" como número).
  return {
    installmentFeePct: String(out.installmentFeePct),
    maxInstallments: Number(out.maxInstallments),
    fallbackSubrinhoMarginPct: String(out.fallbackSubrinhoMarginPct),
    fallbackAffiliateMarginPct: String(out.fallbackAffiliateMarginPct),
    maxAffiliateMarginPct: String(out.maxAffiliateMarginPct),
    payoutBusinessDays: Number(out.payoutBusinessDays),
    pixExpirationMinutes: Number(out.pixExpirationMinutes),
  };
}

export async function updateSettings(tx: Tx, patch: Partial<PlatformSettings>) {
  for (const [key, value] of Object.entries(patch)) {
    if (!(key in DEFAULT_SETTINGS) || value === undefined) continue;
    const existing = await tx.select().from(settings).where(eq(settings.key, key));
    if (existing.length) {
      await tx.update(settings).set({ value: value as never, updatedAt: new Date() }).where(eq(settings.key, key));
    } else {
      await tx.insert(settings).values({ key, value: value as never });
    }
  }
}

/** Dados da empresa da plataforma (páginas legais das lojas: quem processa pagamentos e dados). */
export type CompanyInfo = { legalName: string; document: string; address: string; privacyEmail: string };

export const EMPTY_COMPANY: CompanyInfo = { legalName: "", document: "", address: "", privacyEmail: "" };

export async function getCompanyInfo(tx: Tx): Promise<CompanyInfo> {
  const [row] = await tx.select().from(settings).where(eq(settings.key, "company"));
  const v = (row?.value ?? {}) as Partial<CompanyInfo>;
  return {
    legalName: String(v.legalName ?? ""),
    document: String(v.document ?? ""),
    address: String(v.address ?? ""),
    privacyEmail: String(v.privacyEmail ?? ""),
  };
}

export async function updateCompanyInfo(tx: Tx, info: CompanyInfo) {
  await tx
    .insert(settings)
    .values({ key: "company", value: info as never })
    .onConflictDoUpdate({ target: settings.key, set: { value: info as never, updatedAt: new Date() } });
}

async function readKey<T>(tx: Tx, key: string): Promise<Partial<T> | null> {
  const [row] = await tx.select().from(settings).where(eq(settings.key, key));
  return row ? ((row.value ?? {}) as Partial<T>) : null;
}

export async function writeSetting(tx: Tx, key: string, value: unknown) {
  await tx
    .insert(settings)
    .values({ key, value: value as never })
    .onConflictDoUpdate({ target: settings.key, set: { value: value as never, updatedAt: new Date() } });
}

/** Política de cancelamento das casas (src/lib/cancellation.ts). */
export async function getCancellationRules(tx: Tx): Promise<CancellationRules> {
  const v = await readKey<CancellationRules>(tx, "cancellation");
  const n = (x: unknown, def: number) => (Number.isFinite(Number(x ?? NaN)) ? Number(x) : def);
  const d = SUGGESTED_RULES;
  return {
    published: v?.published === true,
    fullDays: n(v?.fullDays, d.fullDays),
    fullFeePct: n(v?.fullFeePct, d.fullFeePct),
    partialDays: n(v?.partialDays, d.partialDays),
    partialPct: n(v?.partialPct, d.partialPct),
  };
}

/** Vídeo do topo feito com fotos das casas Luxury, usado enquanto o painel não tiver outro. */
export const DEFAULT_HOME_VIDEO = { url: "/video/home.mp4", mobile: "/video/home-mobile.mp4" };

/** Vídeo de fundo do topo da home (vazio = vídeo padrão). `mobile` = versão leve para o celular. */
export type HomeVideo = { url: string; mobile: string };

export async function getHomeVideo(tx: Tx): Promise<HomeVideo> {
  const v = await readKey<HomeVideo>(tx, "homeVideo");
  return { url: String(v?.url ?? ""), mobile: String(v?.mobile ?? "") };
}
