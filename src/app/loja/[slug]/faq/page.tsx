import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/server/db";
import { getCancellationRules, getSettings } from "@/server/settings";
import { paymentProvider } from "@/server/payments/provider";
import { cancellationLine } from "@/lib/cancellation";
import { getStore, storeBase } from "../_lib/store";

export const metadata = { title: "Perguntas frequentes", description: "Tire as suas dúvidas sobre as casas de temporada da VPO em Orlando." };

type Item = { q: string; a: string };

export default async function FaqPage({ params }: { params: Promise<{ slug: string }> }) {
  const store = await getStore((await params).slug);
  const sb = await storeBase(store);
  const [settings, rules] = await Promise.all([getSettings(db), getCancellationRules(db)]);
  const pix = paymentProvider().pixAvailable;
  const line = cancellationLine(rules);
  const whatsapp = store.whatsapp?.replace(/\D/g, "");
  const groups: { title: string; items: Item[] }[] = [
    {
      title: "A casa",
      items: [
        { q: "É uma casa ou um hotel?", a: "É uma casa inteira, só para o seu grupo. Vocês têm quartos, sala, cozinha e, na maioria das casas, piscina privativa, dentro de um condomínio. Não há recepção nem serviço de quarto: a entrada é com um código na fechadura eletrônica." },
        { q: "A casa é igual às fotos?", a: "Sim. As fotos são da casa que você está reservando, e não de um modelo parecido. Um móvel ou objeto de decoração pode ter sido trocado na manutenção, mas o espaço é o mesmo." },
        { q: "O que a casa tem?", a: "Ar-condicionado central, cozinha completa com utensílios, lavadora e secadora, Wi-Fi e TV, além de roupa de cama e toalhas de banho. A lista completa está na página de cada casa. Toalhas de rosto e de piscina não estão incluídas." },
        { q: "A casa já vem com produtos de higiene e limpeza?", a: "Há um kit inicial pequeno, para o primeiro dia: papel higiênico, papel-toalha, sacos de lixo, sabonete, shampoo e detergente. O restante fica por conta do grupo, e a VPO pode cuidar das compras de mercado antes da sua chegada." },
        { q: "A que distância fica da Disney?", a: "Depende da casa. Na página de cada uma há um mapa com o tempo estimado de carro até a Disney, a Universal, o SeaWorld e outros pontos. Na busca, use a visão de mapa para comparar." },
      ],
    },
    {
      title: "Piscina",
      items: [
        { q: "A piscina é só nossa? Quem cuida dela?", a: "Nas casas com o selo de piscina privativa, sim. A limpeza é feita por profissionais, uma vez por semana. Não há salva-vidas, então as crianças precisam estar sempre com um adulto." },
        { q: "A piscina é aquecida?", a: "O aquecimento é opcional e cobrado por dia, com mínimo de 2 dias seguidos. Peça com 48 horas de antecedência, porque a água leva até 24 horas para aquecer. Em dias muito frios o aquecedor rende menos." },
      ],
    },
    {
      title: "Durante a estadia",
      items: [
        { q: "É seguro?", a: "As casas ficam em condomínios residenciais, muitos deles com portaria e acesso controlado. A porta abre com um código exclusivo da sua estadia." },
        { q: "Tem limpeza durante a estadia?", a: "A casa é entregue limpa e vistoriada, e não há limpeza diária. Se quiser uma arrumação no meio da viagem, é só pedir: ela é cobrada à parte." },
        { q: "Tem atendimento em português?", a: "Sim. A equipe da VPO fala português, mora em Orlando e acompanha você antes e durante a viagem, com plantão 24 horas para emergências na casa." },
        { q: "Quais são os horários de check-in e check-out?", a: "O check-in é a partir das 16h e o check-out até as 10h, salvo indicação diferente na página da casa. Para entrar antes ou sair depois, consulte a VPO." },
        { q: "Posso receber encomendas na casa?", a: "Sim, por UPS, FedEx ou DHL. O correio americano (USPS) não entrega nas casas, então confira a transportadora antes de comprar." },
        { q: "Pode levar animais, fumar ou fazer festa?", a: "Não. Animais, fumo (dentro e fora da casa) e festas não são permitidos. As regras completas estão nos Termos de uso." },
      ],
    },
    {
      title: "Reserva e pagamento",
      items: [
        { q: "A minha reserva é segura?", a: "Antes de cobrar, o site confere a disponibilidade da casa em tempo real. Depois do pagamento, você acompanha tudo na sua conta e recebe o voucher com o endereço e as instruções de acesso." },
        { q: "Quais são as formas de pagamento?", a: `Cartão de crédito em até ${settings.maxInstallments}x sem juros${pix ? ", ou Pix à vista" : ""}. Todos os preços estão em reais.` },
        { q: "O preço mostrado é o total?", a: "É. O valor já inclui taxas e impostos, e é exatamente o que você paga pela casa. Só os serviços que você pedir à parte, como aquecimento da piscina ou transfer, são combinados separadamente." },
        { q: "E se eu precisar cancelar?", a: line ? `As regras dependem da antecedência. ${line.charAt(0).toUpperCase()}${line.slice(1)}` : "A condição de cancelamento aparece antes do pagamento, no checkout, e fica registrada no voucher. A página de Cancelamento e reembolso explica como pedir." },
      ],
    },
  ];
  return (
    <main className="mx-auto max-w-[1100px] px-5 pt-14 sm:px-10 sm:pt-20">
      <h1 className="text-[clamp(2.6rem,6vw,5rem)] font-light leading-[0.95] tracking-[-0.05em]">
        Perguntas <span className="text-accent-ink">frequentes</span>
      </h1>
      <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">O que as famílias mais perguntam antes de reservar uma casa em Orlando.</p>
      <div className="mt-14 space-y-14">
        {groups.map((g) => (
          <section key={g.title} className="grid gap-4 lg:grid-cols-[240px_1fr] lg:gap-10">
            <h2 className="text-[20px] font-medium tracking-[-0.02em] text-ink lg:pt-5">{g.title}</h2>
            <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
              {g.items.map((i) => (
                <details key={i.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] font-medium tracking-[-0.015em] text-ink [&::-webkit-details-marker]:hidden">
                    {i.q}
                    <Plus className="h-5 w-5 shrink-0 text-accent-ink transition duration-300 group-open:rotate-45" aria-hidden />
                  </summary>
                  <p className="max-w-2xl pb-6 text-[16px] leading-relaxed text-ink/75">{i.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="mt-16 flex flex-wrap items-center gap-x-6 gap-y-3 text-[15px]">
        {whatsapp && (
          <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold text-accent-fg">
            Perguntar no WhatsApp
          </a>
        )}
        <Link href={`${sb}/termos`} className="vpo-link font-medium">
          Termos de uso
        </Link>
        <Link href={`${sb}/cancelamento`} className="vpo-link font-medium">
          Cancelamento e reembolso
        </Link>
      </div>
    </main>
  );
}
