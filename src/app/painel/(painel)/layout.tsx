import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowLeftRight,
  Gem,
  History,
  LayoutDashboard,
  LogOut,
  Percent,
  Plug,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  TicketPercent,
} from "lucide-react";
import { VpoLogo } from "@/components/brand";
import { PanelShell, type NavItem } from "@/components/panel-shell";
import { dailyBackdrop } from "@/lib/images";
import { requireSubrinhoUser } from "@/server/auth/session";
import { ROLE_LABEL } from "../_lib/labels";
import { logoutSubrinho } from "./actions";

export const metadata: Metadata = {
  title: { default: "Painel VPO", template: "%s · Painel VPO" },
  robots: { index: false, follow: false },
};

const NAV: NavItem[] = [
  { href: "/painel", label: "Visão geral", icon: <LayoutDashboard />, exact: true },
  { href: "/painel/pedidos", label: "Pedidos", icon: <ShoppingBag /> },
  { href: "/painel/luxury", label: "Luxury", icon: <Gem /> },
  { href: "/painel/margens", label: "Margens", icon: <Percent /> },
  { href: "/painel/cupons", label: "Cupons", icon: <TicketPercent /> },
  { href: "/painel/cambio", label: "Câmbio", icon: <ArrowLeftRight /> },
  { href: "/painel/notas", label: "Notas fiscais", icon: <Receipt /> },
  { href: "/painel/loja", label: "Loja", icon: <Store /> },
  { href: "/painel/fornecedores", label: "Fornecedor", icon: <Plug /> },
  { href: "/painel/monitoramento", label: "Monitoramento", icon: <Activity /> },
  { href: "/painel/historico", label: "Histórico", icon: <History /> },
  { href: "/painel/configuracoes", label: "Configurações", icon: <Settings /> },
  { href: "/painel/seguranca", label: "Segurança", icon: <ShieldCheck /> },
];

export default async function SubrinhoPanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSubrinhoUser();
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <PanelShell
      backdrop={dailyBackdrop()}
      brand={
        <Link href="/painel" aria-label="Painel VPO, início">
          <VpoLogo tone="dark" className="h-9 w-auto" />
        </Link>
      }
      badge={
        <span className="inline-flex rounded-full bg-white/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/60 ring-1 ring-white/70">
          Painel VPO
        </span>
      }
      nav={NAV}
      user={
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-sm font-semibold text-brand-fg shadow-[0_6px_14px_-6px_var(--color-brand)]" aria-hidden>
            {initials || "S"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-ink">{user.name}</p>
            <p className="truncate text-xs text-ink/55">{ROLE_LABEL[user.role]}</p>
          </div>
          <form action={logoutSubrinho}>
            <button
              type="submit"
              className="grid h-9 w-9 place-items-center rounded-xl text-ink/60 transition hover:bg-white hover:text-ink"
              title="Sair"
              aria-label="Sair do painel"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </form>
        </div>
      }
    >
      {children}
    </PanelShell>
  );
}
