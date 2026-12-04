import Link from "next/link";
import { ArrowLeftRight, CalendarDays, ChevronRight, Coins, HandCoins, Receipt, ShoppingBag, TicketPercent, TrendingUp } from "lucide-react";
import {
  Alert,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  Stat,
  Table,
  Td,
  Th,
  THead,
  Tr,
} from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui-client";
import { db } from "@/server/db";
import { requireSubrinhoUser } from "@/server/auth/session";
import { listOrdersForSubrinho } from "@/server/orders/queries";
import { getCurrentFx, FOREIGN_CURRENCIES } from "@/server/fx";
import { BOOKING_STATUS_LABEL, bookingsNeedingAction } from "@/server/bookings/service";
import {
  currentPeriods,
  fortnightReportFor,
  openPayoutForecast,
  paidKpis,
  pendingPaymentCount,
  upcomingPayouts,
  type Kpis,
} from "@/server/subrinho/dashboard";
import { brl, date, dateTime, fxRate, orderNumber } from "@/lib/format";
import { Fit, OrderStatusBadge } from "../_components/bits";
import { periodLabel } from "../_lib/dates";
import { canDo, CURRENCY_LABEL, PERMS } from "../_lib/labels";

export const metadata = { title: "Visão geral" };

function KpiGrid({ k }: { k: Kpis }) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 xl:grid-cols-5">
      <Stat label="GMV cobrado" value={<Fit>{brl(k.gmv)}</Fit>} tone="brand" icon={<TrendingUp className="h-4 w-4" aria-hidden />} hint={`Custo ${brl(k.costBrl)}`} />
      <Stat label="Receita VPO" value={<Fit>{brl(k.subrinhoRevenue)}</Fit>} tone="dark" icon={<Coins className="h-4 w-4" aria-hidden />} hint="Margem − descontos VPO" />
      <Stat
        label="Descontos"
        value={<Fit>{brl(k.discounts)}</Fit>}
        icon={<TicketPercent className="h-4 w-4 text-muted" aria-hidden />}
      />
      <Stat label="Pedidos pagos" value={k.orders} icon={<ShoppingBag className="h-4 w-4 text-muted" aria-hidden />} />
      <Stat label="Ticket médio" value={<Fit>{brl(k.avgTicket)}</Fit>} icon={<Receipt className="h-4 w-4 text-muted" aria-hidden />} />
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireSubrinhoUser();
  const p = currentPeriods();

  const [fortnightK, monthK, fx, recent, pending, toIssue] = await Promise.all([
    paidKpis(db, p.fortnight.start, p.fortnight.end),
    paidKpis(db, p.month.start, p.month.end),
    getCurrentFx(db),
    listOrdersForSubrinho(db, { limit: 8 }),
    pendingPaymentCount(db),
    bookingsNeedingAction(db),
  ]);
  const staleFx = FOREIGN_CURRENCIES.map((c) => ({ c, r: fx[c] })).filter((x) => x.r && Date.now() - new Date(x.r.fetchedAt).getTime() > 24 * 3_600_000);
  const monthName = new Date(`${p.month.start}T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <PageHeader
        title={`Olá, ${user.name.split(" ")[0]}!`}
        subtitle="Resumo das vendas de casas e do câmbio."
        actions={
          <ButtonLink href="/painel/pedidos" variant="outline">
            Ver pedidos
          </ButtonLink>
        }
      />

      {!user.totpEnabledAt && (
        <Alert tone="info" className="mb-6" title="Proteja o seu acesso">
          Ligue a verificação em duas etapas: além da senha, o login passa a pedir o código do app autenticador do seu celular.{" "}
          <a href="/painel/seguranca" className="font-semibold underline">
            Ligar agora
          </a>
        </Alert>
      )}

      {toIssue.total > 0 && (
        <Alert tone="warning" className="mb-6" title={`${toIssue.total} reserva(s) de casa aguardando a equipe`}>
          <p>Pedidos pagos com reserva ainda não emitida (ou com falha) no fornecedor:</p>
          <ul className="mt-2 space-y-1">
            {toIssue.items.map((x) => (
              <li key={x.itemId}>
                <Link href={`/painel/pedidos/${x.orderId}`} className="font-semibold underline-offset-2 hover:underline">
                  #{x.number} · {x.title}
                </Link>{" "}
                <span className="text-xs">({BOOKING_STATUS_LABEL[x.status ?? ""] ?? x.status}{x.serviceDate ? ` · check-in ${date(x.serviceDate)}` : ""})</span>
              </li>
            ))}
          </ul>
        </Alert>
      )}
      {staleFx.length > 0 && (
        <Alert tone="warning" className="mb-6" title="Câmbio desatualizado">
          {staleFx.map((x) => `${x.c} R$ ${Number(x.r!.rate).toLocaleString("pt-BR", { minimumFractionDigits: 4 })} desde ${dateTime(new Date(x.r!.fetchedAt))}`).join(" · ")}. Os preços em
          moeda estrangeira (hotéis, ingressos) usam essa cotação.{" "}
          <Link href="/painel/cambio" className="font-semibold underline-offset-2 hover:underline">
            Atualizar câmbio
          </Link>
        </Alert>
      )}
      {pending > 0 && (
        <Alert tone="info" className="mb-6">
          <Link href="/painel/pedidos?status=PENDING_PAYMENT" className="font-semibold underline-offset-2 hover:underline">
            {pending} pedido(s) aguardando pagamento
          </Link>
        </Alert>
      )}

      <section aria-labelledby="kpi-fortnight" className="mb-8">
        <h2 id="kpi-fortnight" className="mb-3 flex flex-wrap items-baseline gap-2 text-lg font-semibold text-ink">
          Quinzena atual <span className="text-sm font-semibold text-muted">{periodLabel(p.fortnight.start, p.fortnight.end)}</span>
        </h2>
        <KpiGrid k={fortnightK} />
      </section>

      <section aria-labelledby="kpi-month" className="mb-8">
        <h2 id="kpi-month" className="mb-3 flex flex-wrap items-baseline gap-2 text-lg font-semibold text-ink">
          Mês atual <span className="text-sm font-semibold capitalize text-muted">{monthName}</span>
        </h2>
        <KpiGrid k={monthK} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Câmbio vigente"
            subtitle="Usado em todos os preços novos"
            actions={
              <ButtonLink href="/painel/cambio" variant="ghost" size="sm" aria-label="Gerenciar câmbio">
                <ArrowLeftRight className="h-4 w-4" aria-hidden />
              </ButtonLink>
            }
          />
          <CardBody className="space-y-3">
            {FOREIGN_CURRENCIES.map((c) => {
              const r = fx[c];
              return (
                <div key={c} className="flex items-center justify-between rounded-xl bg-surface/60 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">{CURRENCY_LABEL[c]}</p>
                    <p className="text-xs text-muted">{r ? `${r.source} · ${dateTime(r.fetchedAt)}` : "Sem cotação cadastrada"}</p>
                  </div>
                  <p className="text-xl font-semibold tabular text-ink">{r ? `R$ ${fxRate(r.rate)}` : "-"}</p>
                </div>
              );
            })}
          </CardBody>
        </Card>

      </div>

      <Card className="mt-6">
        <CardHeader
          title="Últimos pedidos"
          actions={
            <ButtonLink href="/painel/pedidos" variant="ghost" size="sm">
              Todos <ChevronRight className="h-4 w-4" aria-hidden />
            </ButtonLink>
          }
        />
        {recent.length === 0 ? (
          <EmptyState title="Nenhum pedido ainda" icon={<ShoppingBag className="h-10 w-10" />} />
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Pedido</Th>
                <Th>Afiliado</Th>
                <Th>Cliente</Th>
                <Th>Status</Th>
                <Th>Criado em</Th>
                <Th className="text-right">Total cobrado</Th>
                <Th className="text-right">Receita VPO</Th>
              </tr>
            </THead>
            <tbody>
              {recent.map(({ order: o, affiliateName }) => (
                <Tr key={o.id}>
                  <Td>
                    <Link href={`/painel/pedidos/${o.id}`} className="font-semibold text-brand-ink hover:underline">
                      {orderNumber(o.number)}
                    </Link>
                  </Td>
                  <Td>{affiliateName}</Td>
                  <Td>{o.customerData.name}</Td>
                  <Td>
                    <OrderStatusBadge status={o.status} />
                  </Td>
                  <Td className="whitespace-nowrap">{dateTime(o.createdAt)}</Td>
                  <Td className="text-right font-semibold tabular">{brl(o.amountCharged)}</Td>
                  <Td className="text-right tabular">{brl(o.subrinhoRevenue)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
