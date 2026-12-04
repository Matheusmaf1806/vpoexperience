/** Webhook da Stripe do guiamento: pagamento aprovado manda o e-mail de confirmação. */
import { handleGuideWebhook } from "@/server/guiamento/stripe";

export async function POST(req: Request) {
  const r = await handleGuideWebhook(await req.text(), req.headers.get("stripe-signature"));
  return Response.json(r.body, { status: r.status });
}
