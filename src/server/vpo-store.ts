import { eq } from "drizzle-orm";
import { cache } from "react";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { affiliates } from "@/server/db/schema";
import { VPO_SLUG } from "@/lib/vpo";

/** A loja da VPO Experience (única). */
export const getVpoStore = cache(async () => {
  const [a] = await db.select().from(affiliates).where(eq(affiliates.slug, VPO_SLUG));
  if (!a) notFound();
  return a;
});
