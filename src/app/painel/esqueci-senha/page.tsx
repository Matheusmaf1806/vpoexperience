import type { Metadata } from "next";
import Link from "next/link";
import { AuthSplit } from "@/components/auth-split";
import { Field, Input } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui-client";
import { requestResetSubrinhoAction } from "../login/actions";

const BLOCK = (
  <>
    A casa certa<br />em <span className="text-brand-ink">Orlando.</span>
  </>
);

export const metadata: Metadata = { title: { absolute: "Esqueci minha senha · Painel VPO" }, robots: { index: false, follow: false } };

export default function SubrinhoForgotPage() {
  return (
    <AuthSplit label="Painel VPO" title="Esqueci minha senha" description="Informe o seu e-mail da equipe. Enviamos um link para criar uma nova senha." tone="dark" footnote="Acesso restrito à equipe VPO." blockTitle={BLOCK}>
      <ActionForm action={requestResetSubrinhoAction} className="space-y-4">
        <Field label="E-mail">
          <Input type="email" name="email" autoComplete="username" required placeholder="voce@vpoexperience.com" />
        </Field>
        <SubmitButton className="mt-2 w-full" size="lg" variant="dark" pendingText="Enviando…">
          Enviar link
        </SubmitButton>
        <p className="text-center text-[13px]">
          <Link href="/painel/login" className="font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
            Voltar para o login
          </Link>
        </p>
      </ActionForm>
    </AuthSplit>
  );
}
