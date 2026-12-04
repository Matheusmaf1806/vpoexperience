/** Cria o pagamento do guiamento remoto na Stripe (sempre cobrado em USD). */
import { createPaymentIntent, validateGuidePayment, type GuidePayment } from "@/server/guiamento/stripe";

export async function POST(req: Request) {
  try {
    const data = (await req.json()) as Partial<GuidePayment>;
    validateGuidePayment(data);
    return Response.json(await createPaymentIntent(data));
  } catch (e) {
    console.error("[guiamento] Erro ao criar payment intent:", e);
    return Response.json({ error: (e as Error).message || "Falha ao criar payment intent" }, { status: 400 });
  }
}
