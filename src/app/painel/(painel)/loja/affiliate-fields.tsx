/** Campos do cadastro da VPO Experience (empresa e contatos exibidos na loja). */
import type { affiliates } from "@/server/db/schema";
import { Field, Input } from "@/components/ui";

type Affiliate = typeof affiliates.$inferSelect;

export function AffiliateFields({ a }: { a?: Affiliate }) {
  return (
    <div className="space-y-6">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Empresa</legend>
        <Field label="Nome fantasia *" hint="Exibido na loja">
          <Input name="name" required maxLength={120} defaultValue={a?.name} />
        </Field>
        <input type="hidden" name="active" value="on" />
        <input type="hidden" name="slug" value={a?.slug} />
        <Field label="Razão social">
          <Input name="legalName" maxLength={200} defaultValue={a?.legalName ?? ""} />
        </Field>
        <Field label="CNPJ / CPF">
          <Input name="document" maxLength={30} defaultValue={a?.document ?? ""} />
        </Field>
        <Field label="E-mail de contato">
          <Input type="email" name="email" maxLength={200} defaultValue={a?.email ?? ""} />
        </Field>
        <Field label="Telefone">
          <Input name="phone" maxLength={40} defaultValue={a?.phone ?? ""} />
        </Field>
        <Field label="WhatsApp" hint="Somente números, com DDI (ex.: 5511999990000)">
          <Input name="whatsapp" maxLength={20} inputMode="numeric" defaultValue={a?.whatsapp ?? ""} />
        </Field>
      </fieldset>


    </div>
  );
}
