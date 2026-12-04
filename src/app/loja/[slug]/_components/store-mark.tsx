import { VpoLogo } from "@/components/brand";
import { cn } from "@/components/ui";
import type { Store } from "../_lib/store";

/** Logo da VPO Experience: texto branco em fundo escuro (`onDark`), preto no claro; a digital é sempre rosa. */
export function StoreMark({ className, onDark }: { store?: Pick<Store, "name" | "logoUrl" | "logoOnDarkUrl">; className?: string; onDark?: boolean }) {
  return <VpoLogo tone={onDark ? "light" : "dark"} className={cn("h-10 w-auto", className)} />;
}
