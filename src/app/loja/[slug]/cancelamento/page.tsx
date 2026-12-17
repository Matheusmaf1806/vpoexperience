import { db } from "@/server/db";
import { getCancellationRules } from "@/server/settings";
import { cancellationPolicy } from "@/lib/legal";
import { getStore, storeBase } from "../_lib/store";
import { LegalPage } from "../_components/legal-page";
import { legalStore } from "../_lib/legal-store";

export const metadata = { title: "Cancelamento e reembolso" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const store = await getStore((await params).slug);
  const legal = legalStore(store);
  return <LegalPage doc={cancellationPolicy(legal, await getCancellationRules(db))} base={await storeBase(store)} />;
}
