/**
 * Dados de demonstração, criados pelos próprios serviços (mesmas regras de produção).
 *
 * Acessos:
 *   Painel VPO  → /subrinho/login   admin@subrinho.com.br      / subrinho123
 *   Painel Afiliado  → /afiliado/login   ana@viagensdaana.com.br    / afiliado123  (ADMIN)
 *                                         bruno@viagensdaana.com.br  / afiliado123  (AGENT)
 *   Loja             → /loja/viagens-da-ana  maria@cliente.com.br   / cliente123
 */
import "./env";
// o seed nunca fala com o gateway de pagamento real
process.env.PAYMENT_PROVIDER = "mock";
import { eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/server/db";
import { carts, cartViews, holidays, orders, settings, suppliers } from "../src/server/db/schema";
import { createAffiliate, createSubrinhoUser } from "../src/server/admin/affiliates";
import { upsertMarginRule } from "../src/server/admin/margins";
import { createCoupon } from "../src/server/admin/coupons";
import { recordFxRate } from "../src/server/fx";
import { updateBranding } from "../src/server/admin/branding";
import { photo } from "../src/lib/images";
import { VPO_SLUG } from "../src/lib/vpo";
import { DEFAULT_SETTINGS } from "../src/server/settings";
import { SUPPLIERS, getAdapter } from "../src/server/suppliers/registry";
import { addQuoteToCart, createCart, recordCartView, type CartActor } from "../src/server/cart/service";
import { findOrCreateCustomer, markOrderPaid, placeOrder } from "../src/server/checkout/service";
import { addDays, todayLocal } from "../src/lib/tz";

// Os dados de demonstração usam sempre o catálogo simulado (nunca as APIs reais dos fornecedores).
process.env.SUPPLIERS_MODE = "mock";

const db = getDb();
const today = todayLocal();
const future = (n: number) => addDays(today, n);
const at = (date: string, time = "14:00") => new Date(`${date}T${time}:00-03:00`);

const [already] = await db.select().from(suppliers).limit(1);
if (already) {
  console.log("Banco já possui dados — rode `npm run db:reset` para recriar.");
  await closeDb();
  process.exit(0);
}

// ───────── Configuração base ─────────
await db.insert(suppliers).values(SUPPLIERS.map(({ ref: _ref, ...s }) => s));
await db.insert(settings).values(Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ key, value: value as never })));
await recordFxRate(db, { currency: "USD", rate: "5.42", source: "manual" });
await recordFxRate(db, { currency: "EUR", rate: "5.86", source: "manual" });
await db.insert(holidays).values([
  { date: "2026-12-25", name: "Natal" },
  { date: "2027-01-01", name: "Confraternização Universal" },
]);

const owner = await createSubrinhoUser(db, { name: "Equipe VPO", email: "equipe@vpoexperience.com", password: "vpo12345", role: "OWNER" });
await createSubrinhoUser(db, { name: "Financeiro VPO", email: "financeiro@vpoexperience.com", password: "vpo12345", role: "FINANCE" });

// Margem da VPO sobre o custo da Master (exemplo; ajuste em Painel VPO › Margens)
await upsertMarginRule(db, { owner: "SUBRINHO", scope: "DEFAULT", marginPct: "10", label: "Padrão VPO" }, owner.id);

// ───────── A loja (única) ─────────
const vpo = await createAffiliate(
  db,
  { name: "VPO Experience", slug: VPO_SLUG, email: "contato@vpoexperience.com", whatsapp: "", brandColor: "#EA559B" },
  { name: "Equipe VPO", email: "loja@vpoexperience.com", password: "vpo12345" },
);
await updateBranding(db, vpo.id, {
  brandColor: "#EA559B", darkColor: "#0B0B0C", fontFamily: "inter-tight",
  logoUrl: "/brand/vpo-logo.svg", logoOnDarkUrl: "/brand/vpo-logo.svg", faviconUrl: null,
  heroTitle: "A casa certa\nem Orlando.", heroSubtitle: "Casas de temporada com piscina, escolhidas e acompanhadas pela VPO, do primeiro clique à entrega das chaves.",
  heroImageUrl: photo("1613490493576-7fde63acd811", 2000), heroImage2Url: photo("villaPool", 1200),
  tagline: "Casas de temporada em Orlando, com o cuidado VPO.", instagram: "vpoexperience", showPoweredBy: false,
});

await createCoupon(db, "SUBRINHO", { code: "BEMVINDO", description: "5% na primeira casa", discountType: "PERCENT", percentOff: "5", maxDiscount: "500", categories: ["HOUSES"] }, { type: "SUBRINHO", id: owner.id });

// Clientes
const { customer: maria } = await findOrCreateCustomer(db, vpo.id, { name: "Maria Oliveira", email: "maria@cliente.com.br", phone: "(11) 98888-1111", document: "123.456.789-09", birthDate: "1988-04-12", password: "cliente123" });
const { customer: joao } = await findOrCreateCustomer(db, vpo.id, { name: "João Pereira", email: "joao@cliente.com.br", phone: "(21) 97777-2222", document: "987.654.321-00", password: "cliente123" });

// ───────── Carrinhos e pedidos ─────────
const MVH = "MASTER_VACATION_HOME";
async function houseCart(actor: CartActor, productId: string, checkIn: string, nights: number, pax: { adults: number; children: number }, createdAt: Date, views: number) {
  const cart = await createCart(db, vpo.id, actor);
  await addQuoteToCart(db, cart, await getAdapter(MVH).quote({ productId, checkIn, checkOut: addDays(checkIn, nights), pax }));
  await db.update(carts).set({ createdAt, updatedAt: createdAt }).where(eq(carts.id, cart.id));
  for (let i = 0; i < views; i++) await recordCartView(db, cart, { page: i % 3 === 0 ? "checkout" : "cart", visitorId: `seed-${i % 2}`, viewerType: i % 2 ? "CUSTOMER" : null, userAgent: "seed" });
  await db.update(cartViews).set({ viewedAt: new Date(createdAt.getTime() + 3600_000) }).where(eq(cartViews.cartId, cart.id));
  const [fresh] = await db.select().from(carts).where(eq(carts.id, cart.id));
  return fresh;
}

// Pedido pago no cartão: Windsor Hills, 8 noites, família de 4
const c1 = await houseCart({ type: "CUSTOMER", id: joao.id }, "windsor-hills-5", future(58), 8, { adults: 2, children: 2 }, at("2026-11-08", "09:00"), 4);
const r1 = await placeOrder(db, {
  cart: c1, customer: joao, payer: { name: joao.name, document: joao.document ?? "", email: joao.email, phone: joao.phone },
  travelers: [{ name: joao.name, document: joao.document }], paymentMethod: "CARD", installments: 10,
  card: { holder: joao.name.toUpperCase(), number: "4111111111111111", expiry: "12/30", cvv: "123", installments: 10 },
  revalidate: false, now: at("2026-11-12", "11:20"), demoPayment: true, userAgent: "seed",
});
await db.update(orders).set({ createdAt: at("2026-11-12", "11:00") }).where(eq(orders.id, r1.order.id));

// Pedido no Pix, pago: Encore, 7 noites, grupo grande
const c2 = await houseCart({ type: "CUSTOMER", id: maria.id }, "encore-9", future(80), 7, { adults: 8, children: 6 }, at("2026-11-17", "19:30"), 11);
const r2 = await placeOrder(db, { cart: c2, customer: maria, payer: { name: maria.name, document: maria.document ?? "", email: maria.email, phone: maria.phone }, travelers: [{ name: maria.name, document: maria.document }], paymentMethod: "PIX", installments: 1, revalidate: false, demoPayment: true, userAgent: "seed" });
await markOrderPaid(db, r2.order.id, { paidAt: at("2026-11-18", "08:05"), ref: r2.order.paymentRef });

// Pix gerado, aguardando pagamento
const c3 = await houseCart({ type: "CUSTOMER", id: maria.id }, "storey-lake-4", future(25), 5, { adults: 2, children: 1 }, new Date(Date.now() - 3600_000), 1);
await placeOrder(db, { cart: c3, customer: maria, payer: { name: maria.name, document: maria.document ?? "", email: maria.email }, travelers: [], paymentMethod: "PIX", installments: 1, revalidate: false });

// Carrinho aberto (abandonado há 5 dias)
await houseCart({ type: "CUSTOMER", id: joao.id }, "windermere-6", future(90), 7, { adults: 4, children: 2 }, new Date(Date.now() - 5 * 86400_000), 9);

console.log("✔ Seed concluído");
console.log("  Painel VPO: /painel/login  equipe@vpoexperience.com / vpo12345");
console.log("  Site:       /entrar         maria@cliente.com.br / cliente123");
await closeDb();
