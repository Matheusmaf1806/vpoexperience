import { ExternalLink } from "lucide-react";
import { ButtonLink, Card, CardBody, CardHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui-client";
import { requireSubrinhoUser } from "@/server/auth/session";
import { getVpoStore } from "@/server/vpo-store";
import { appUrl } from "@/server/store-links";
import { StoreLegalCard } from "@/components/store-legal-card";
import { InfoList, ReadOnlyNotice } from "../../_components/bits";
import { canDo, PERMS } from "../../_lib/labels";
import { testAffiliateMetaAction, updateAffiliateAction, updateAffiliateLegalAction } from "./actions";
import { AffiliateFields } from "./affiliate-fields";

export const metadata = { title: "Loja" };

/** Dados da loja da VPO Experience: empresa, contatos, textos legais, pixel e GA4. */
export default async function StorePage() {
  const user = await requireSubrinhoUser();
  const a = await getVpoStore();
  const canEdit = canDo(user.role, PERMS.affiliates);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Loja</h1>
          <p className="mt-1 text-sm text-muted">Empresa, contatos e políticas exibidos no site de casas.</p>
        </div>
        <ButtonLink href={appUrl()} target="_blank" variant="outline">
          Abrir o site <ExternalLink className="h-4 w-4" aria-hidden />
          <span className="sr-only">(abre em nova aba)</span>
        </ButtonLink>
      </div>
      <Card>
        <CardHeader title="Cadastro" subtitle="Aparece no rodapé, nos e-mails e nos vouchers" />
        <CardBody className="py-5">
          {canEdit ? (
            <ActionForm action={updateAffiliateAction} className="space-y-6">
              <input type="hidden" name="id" value={a.id} />
              <AffiliateFields a={a} />
              <div className="flex justify-end">
                <SubmitButton>Salvar alterações</SubmitButton>
              </div>
            </ActionForm>
          ) : (
            <div className="space-y-4">
              <ReadOnlyNotice />
              <InfoList
                items={[
                  { label: "E-mail", value: a.email },
                  { label: "Telefone", value: a.phone },
                  { label: "WhatsApp", value: a.whatsapp },
                ]}
              />
            </div>
          )}
        </CardBody>
      </Card>
      <div className="mt-6">
        <StoreLegalCard store={a} save={updateAffiliateLegalAction} testMeta={testAffiliateMetaAction} readOnly={!canEdit} hidden={{ affiliateId: a.id }} />
      </div>
    </>
  );
}
