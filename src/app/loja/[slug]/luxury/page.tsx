import { HouseList } from "../_components/house-list";

export const metadata = { title: "Casas Luxury em Orlando" };
// Com datas: cotação das casas livres no período (aluguel, taxas e impostos).
export const maxDuration = 60;

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>> }) {
  return <HouseList slug={(await params).slug} raw={await searchParams} luxury />;
}
