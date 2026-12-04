import { House } from "lucide-react";
import type { Category } from "@/server/db/schema";
import { CATEGORY_LABEL } from "@/server/suppliers/types";

/** A VPO vende só casas de temporada. */
export const STORE_CATEGORIES: { category: Category; slug: string; short: string; icon: typeof House }[] = [{ category: "HOUSES", slug: "casas", short: "Casas", icon: House }];

export const COMING_SOON: { label: string; icon: typeof House }[] = [];

export function categoryIcon(_c: Category) {
  return House;
}

export function categorySlug(_c: Category) {
  return "casas";
}

export const categoryLabel = (c: Category) => CATEGORY_LABEL[c];
