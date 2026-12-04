import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthSplit } from "@/components/auth-split";
import Link from "next/link";
import { Alert, Field, Input } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui-client";
import { currentSubrinhoUser } from "@/server/auth/session";
import { loginSubrinho } from "./actions";

export const metadata: Metadata = { title: { absolute: "Entrar · Painel VPO" }, robots: { index: false, follow: false } };

export default async function SubrinhoLoginPage({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  if (await currentSubrinhoUser()) redirect("/painel");
  const { senha } = await searchParams;

  return (
    <AuthSplit
      label="Painel VPO"
      title="Olá, equipe."
      description="Pedidos, margens, câmbio, cupons e a integração com a Master Vacation Home."
      tone="dark"
      blockTitle={
        <>
          A casa certa<br />em <span className="text-brand-ink">Orlando.</span>
        </>
      }
      footnote="Acesso restrito à equipe VPO."
    >
      {senha === "nova" && (
        <Alert tone="success" className="mb-4">
          Senha nova salva. Entre com ela.
        </Alert>
      )}
      <ActionForm action={loginSubrinho} className="space-y-4">
        <Field label="E-mail">
          <Input type="email" name="email" autoComplete="username" required placeholder="voce@vpoexperience.com" />
        </Field>
        <Field label="Senha">
          <Input type="password" name="password" autoComplete="current-password" required />
        </Field>
        <SubmitButton className="mt-2 w-full" size="lg" variant="dark" pendingText="Entrando…">
          Entrar no painel →
        </SubmitButton>
        <p className="text-center text-[13px]">
          <Link href="/painel/esqueci-senha" className="font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
            Esqueci minha senha
          </Link>
        </p>
      </ActionForm>
    </AuthSplit>
  );
}
