/**
 * Guiamento remoto (o site antigo da VPO, servido em /guiamento a partir de public/guiamento).
 * Mesma lógica do server.js antigo (Express): cria o PaymentIntent na Stripe e, no webhook de
 * pagamento aprovado, manda o e-mail de confirmação pelo template do SendGrid.
 * Usa as APIs REST direto (sem os pacotes stripe e @sendgrid/mail).
 * Variáveis: STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET, SENDGRID_API_KEY, SENDGRID_TEMPLATE_ID.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export type GuidePayment = {
  amount: number;
  currency: string;
  plan: { name: string; days: number; productId?: string };
  passengers: number;
  date: string;
  customer: { fullName: string; email: string; phone?: string; address?: string; city?: string; country?: string };
};

export function validateGuidePayment(d: Partial<GuidePayment>): asserts d is GuidePayment {
  if (!d.amount || d.amount <= 0) throw new Error("Invalid amount");
  if (!d.currency || !["USD", "BRL", "EUR"].includes(String(d.currency).toUpperCase())) throw new Error("Invalid currency");
  if (!d.plan || !d.plan.name || !d.plan.days) throw new Error("Invalid plan data");
  if (!d.passengers || d.passengers <= 0) throw new Error("Invalid passenger count");
  if (!d.date) throw new Error("Invalid date");
  if (!d.customer || !d.customer.fullName || !d.customer.email) throw new Error("Customer information is required");
}

/** Corpo form-urlencoded no formato da Stripe (metadata[chave]=valor). */
export function stripeForm(d: GuidePayment): URLSearchParams {
  const f = new URLSearchParams();
  f.set("amount", String(Math.round(d.amount * 100)));
  f.set("currency", "usd");
  f.set("automatic_payment_methods[enabled]", "true");
  const meta: Record<string, string> = {
    plan: d.plan.name,
    days: String(d.plan.days),
    passengers: String(d.passengers),
    date: d.date,
    service: "vpo-guidance",
    productId: d.plan.productId || "",
    customerName: d.customer.fullName,
    customerEmail: d.customer.email,
    customerPhone: d.customer.phone ?? "",
    customerAddress: d.customer.address ?? "",
    customerCity: d.customer.city ?? "",
    customerCountry: d.customer.country ?? "",
    requestedCurrency: d.currency,
  };
  for (const [k, v] of Object.entries(meta)) f.set(`metadata[${k}]`, v);
  return f;
}

export async function createPaymentIntent(d: GuidePayment): Promise<{ clientSecret: string; paymentIntentId: string }> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe not configured");
  const res = await fetch("https://api.stripe.com/v1/payment_intents", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: stripeForm(d),
  });
  const body = (await res.json()) as { id?: string; client_secret?: string; error?: { message?: string } };
  if (!res.ok || !body.client_secret || !body.id) throw new Error(body.error?.message || "Falha ao criar payment intent");
  return { clientSecret: body.client_secret, paymentIntentId: body.id };
}

/** Confere a assinatura Stripe-Signature (t=…,v1=…) com tolerância de 5 minutos. */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, now = Date.now()): boolean {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.split("=") as [string, string]);
  const t = parts.find(([k]) => k === "t")?.[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !sigs.length || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex"));
  return sigs.some((s) => {
    const b = Buffer.from(s);
    return b.length === expected.length && timingSafeEqual(b, expected);
  });
}

type PaymentIntent = { id: string; amount: number; currency: string; metadata: Record<string, string> };

/** E-mail de confirmação (template dinâmico do SendGrid) para o cliente, o financeiro e a matriz. */
export async function sendGuideConfirmation(pi: PaymentIntent): Promise<void> {
  const key = process.env.SENDGRID_API_KEY;
  const templateId = process.env.SENDGRID_TEMPLATE_ID;
  if (!key || !templateId) {
    console.warn("[guiamento] SendGrid não configurado; e-mail não enviado.");
    return;
  }
  const m = pi.metadata;
  const data = {
    customer_name: m.customerName,
    payment_intent_id: pi.id.replace("pi_", ""),
    plan_name: m.plan,
    plan_days: m.days,
    passengers: m.passengers,
    activation_date: new Date(m.date).toLocaleDateString("pt-BR", { timeZone: "UTC" }),
    total_amount: `${(pi.amount / 100).toFixed(2)} ${pi.currency.toUpperCase()}`,
  };
  // uma personalização por destinatário: ninguém vê o e-mail dos outros (como o envio antigo)
  const to = [
    { email: m.customerEmail, name: m.customerName },
    { email: "financeiro@vpoexperience.com", name: "Financeiro VPO" },
    { email: "matriz@airland.com.br", name: "Matriz Airland" },
  ].filter((r) => r.email);
  const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      personalizations: to.map((r) => ({ to: [r], dynamic_template_data: data })),
      from: { email: "noreply@airland.com.br", name: "VPO Experience" },
      template_id: templateId,
    }),
  });
  if (!res.ok) console.error("[guiamento] Erro no SendGrid:", res.status, await res.text().catch(() => ""));
}

const processed = new Set<string>();

export async function handleGuideWebhook(payload: string, signature: string | null): Promise<{ status: number; body: unknown }> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !verifyStripeSignature(payload, signature, secret)) return { status: 400, body: { error: "Webhook Error: assinatura inválida" } };
  const event = JSON.parse(payload) as { type: string; data: { object: PaymentIntent & { last_payment_error?: { message?: string } } } };
  const pi = event.data.object;
  if (event.type === "payment_intent.succeeded" && pi.metadata?.service === "vpo-guidance" && !processed.has(pi.id)) {
    await sendGuideConfirmation(pi);
    processed.add(pi.id);
  } else if (event.type === "payment_intent.payment_failed") {
    console.log("[guiamento] Pagamento falhou:", pi.id, pi.last_payment_error?.message);
  }
  return { status: 200, body: { received: true } };
}
