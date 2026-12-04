import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { stripeForm, validateGuidePayment, verifyStripeSignature } from "@/server/guiamento/stripe";

const sample = { amount: 49.9, currency: "BRL", plan: { name: "Remote Guide Orlando - 2 Days", days: 2 }, passengers: 3, date: "2027-01-10", customer: { fullName: "Ana", email: "ana@teste.com" } };

describe("guiamento", () => {
  it("valida e monta o pagamento em centavos de dólar", () => {
    expect(() => validateGuidePayment(sample)).not.toThrow();
    expect(() => validateGuidePayment({ ...sample, amount: 0 })).toThrow("Invalid amount");
    const f = stripeForm(sample);
    expect(f.get("amount")).toBe("4990");
    expect(f.get("currency")).toBe("usd");
    expect(f.get("metadata[service]")).toBe("vpo-guidance");
    expect(f.get("metadata[customerEmail]")).toBe("ana@teste.com");
  });
  it("confere a assinatura da Stripe", () => {
    const now = 1_800_000_000_000;
    const t = String(now / 1000);
    const body = '{"type":"x"}';
    const sig = createHmac("sha256", "whsec_x").update(`${t}.${body}`).digest("hex");
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, "whsec_x", now)).toBe(true);
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, "outro", now)).toBe(false);
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, "whsec_x", now + 10 * 60_000)).toBe(false);
    expect(verifyStripeSignature(body, null, "whsec_x", now)).toBe(false);
  });
});
