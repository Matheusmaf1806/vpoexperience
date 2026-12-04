import { redirect } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { ButtonLink, EmptyState } from "@/components/ui";
import { currentCartToken, getStore, storeBase } from "../_lib/store";

export const metadata = { title: "Carrinho" };

export default async function CartRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const store = await getStore((await params).slug);
  const sb = await storeBase(store);
  const token = await currentCartToken(store);
  if (token) redirect(`${sb}/carrinho/${token}`);
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <EmptyState
        icon={<ShoppingCart className="h-12 w-12" />}
        title="Nenhuma casa reservada ainda"
        description="Escolha a casa e as datas: o preço total, com limpeza e impostos, aparece na hora."
        action={<ButtonLink href={`${sb}/casas`} variant="dark" size="lg">Ver as casas →</ButtonLink>}
      />
    </main>
  );
}
