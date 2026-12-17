import { Gem, Search } from "lucide-react";
import { buttonClass, Card, CardBody, CardHeader, EmptyState, Input, PageHeader, Table, Td, Th, THead, Tr } from "@/components/ui";
import { db } from "@/server/db";
import { requireSubrinhoUser } from "@/server/auth/session";
import { luxurySet } from "@/server/luxury";
import { activeSupplierCodes } from "@/server/catalog";
import { adaptersFor } from "@/server/suppliers/registry";
import { productRef } from "@/server/suppliers/refs";
import type { ProductSummary } from "@/server/suppliers/types";
import { ReadOnlyNotice } from "../../_components/bits";
import { InlineActionButton } from "../../_components/inline-action";
import { canDo, PERMS } from "../../_lib/labels";
import { setLuxuryAction } from "./actions";

export const metadata = { title: "Luxury" };
export const maxDuration = 60;

const fold = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default async function LuxuryPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireSubrinhoUser();
  const canEdit = canDo(user.role, PERMS.suppliers);
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const active = await activeSupplierCodes(db);
  const [houses, isLuxury] = await Promise.all([
    Promise.all(adaptersFor("HOUSES", active).map((a) => a.showcase?.().catch(() => [] as ProductSummary[]) ?? [])).then((l) => l.flat()),
    luxurySet(db),
  ]);
  const list = houses.filter((h) => isLuxury(h.supplierCode, h.productId)).sort((a, b) => (a.house?.community ?? "").localeCompare(b.house?.community ?? "") || (a.house?.street ?? "").localeCompare(b.house?.street ?? "", "pt", { numeric: true }));
  const words = fold(q).split(/\s+/).filter(Boolean);
  const found = words.length
    ? houses.filter((h) => {
        const where = fold(`${h.house?.street ?? ""} ${h.house?.code ?? ""} ${h.house?.community ?? ""} ${h.title}`);
        return words.every((w) => where.includes(w));
      })
    : [];

  const rows = (items: ProductSummary[]) => (
    <Table>
      <THead>
        <tr>
          <Th>Endereço</Th>
          <Th>Condomínio</Th>
          <Th>Casa</Th>
          <Th>
            <span className="sr-only">Ações</span>
          </Th>
        </tr>
      </THead>
      <tbody>
        {items.map((h) => {
          const on = isLuxury(h.supplierCode, h.productId);
          const ref = productRef(h.supplierCode, h.productId);
          return (
            <Tr key={ref}>
              <Td className="font-semibold">
                <a href={`/casas/${ref}`} target="_blank" rel="noreferrer" className="hover:underline">
                  {h.house?.street ?? h.title}
                </a>
              </Td>
              <Td>{h.house?.community ?? "Sem condomínio"}</Td>
              <Td className="text-muted">
                {h.house?.bedrooms} quartos, até {h.house?.maxGuests} hóspedes
              </Td>
              <Td className="text-right">
                {canEdit && (
                  <InlineActionButton action={setLuxuryAction} fields={{ ref, on: on ? "0" : "1", title: h.house?.street ?? h.title }} variant={on ? "outline" : "dark"}>
                    {on ? "Retirar" : "Incluir"}
                  </InlineActionButton>
                )}
              </Td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );

  return (
    <>
      <PageHeader title="Luxury" subtitle="Casas da seleção Luxury do site. Entram e saem na hora, com o selo nos cards e na página da casa." />
      {!canEdit && <ReadOnlyNotice>Somente Proprietários e Administradores podem mudar a seleção.</ReadOnlyNotice>}
      <Card>
        <CardHeader title="Incluir uma casa" subtitle="Busque pelo número, pela rua ou pelo condomínio" />
        <CardBody>
          <form className="flex flex-wrap gap-3">
            <Input name="q" defaultValue={q} placeholder="Ex.: 6091 High Seas" aria-label="Buscar casa" className="max-w-md flex-1" />
            <button className={buttonClass("dark", "md")}>
              <Search className="h-4 w-4" aria-hidden /> Buscar
            </button>
          </form>
        </CardBody>
        {q && (found.length ? rows(found.slice(0, 40)) : <p className="px-5 pb-5 text-sm text-muted">Nenhuma casa encontrada para “{q}”.</p>)}
        {found.length > 40 && <p className="px-5 py-4 text-sm text-muted">Mostrando 40 de {found.length}. Escreva mais para refinar.</p>}
      </Card>
      <Card className="mt-4">
        <CardHeader title={`Na seleção (${list.length})`} />
        {list.length ? rows(list) : <EmptyState title="Nenhuma casa na seleção" icon={<Gem className="h-10 w-10" />} />}
      </Card>
    </>
  );
}
