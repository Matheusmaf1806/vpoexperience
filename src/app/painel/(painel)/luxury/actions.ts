"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/ui-client";
import { db } from "@/server/db";
import { requireSubrinhoUser } from "@/server/auth/session";
import { recordAudit } from "@/server/audit";
import { setLuxury } from "@/server/luxury";
import { parseProductRef } from "@/server/suppliers/refs";
import { actionError, FormError, text } from "../../_lib/form";
import { PERMS } from "../../_lib/labels";

export async function setLuxuryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await requireSubrinhoUser(PERMS.suppliers);
    const target = parseProductRef(text(fd, "ref"));
    if (!target) throw new FormError("Casa não encontrada");
    const on = text(fd, "on") === "1";
    const title = text(fd, "title").slice(0, 160);
    await db.transaction(async (tx) => {
      await setLuxury(tx, target.supplierCode, target.productId, on);
      await recordAudit(tx, { actor: { type: "SUBRINHO", id: user.id, name: user.name }, action: "luxury.set", entity: "house", entityId: target.productId, summary: `${on ? "Incluiu" : "Retirou"} ${title || "uma casa"} ${on ? "na" : "da"} seleção Luxury` });
    });
    revalidatePath("/", "layout");
    return { ok: true, message: on ? "Incluída" : "Retirada" };
  } catch (e) {
    return actionError(e);
  }
}
