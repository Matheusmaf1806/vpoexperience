/** Chave pública da Stripe para o checkout do guiamento (/guiamento). */
export function GET() {
  const key = process.env.STRIPE_PUBLISHABLE_KEY;
  if (!key) return Response.json({ error: "Stripe publishable key not configured" }, { status: 500 });
  return Response.json({ publishableKey: key });
}
