"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireSeller } from "@/lib/auth";
import { deleteRow, getScreen, runRowAction, saveRow } from "@/lib/crud";
import type { FormState } from "@/components/ActionForm";

async function guard(area: "admin" | "seller", key: string) {
  const user = area === "admin" ? await requireAdmin() : await requireSeller();
  const s = getScreen(area, key);
  if (!s) throw new Error("Tela inexistente");
  return { s, sellerId: area === "seller" ? user.id : undefined, base: area === "admin" ? `/admin/t/${key}` : `/dashboard/t/${key}` };
}

export async function saveCrud(area: "admin" | "seller", key: string, id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const { s, sellerId, base } = await guard(area, key);
  if (s.readonly) return { error: "Somente leitura." };
  let saved;
  try {
    saved = await saveRow(s, id, fd, sellerId);
  } catch (e) {
    console.error(e);
    return { error: `Não foi possível salvar: ${(e as Error).message.split("\n").slice(-1)[0]}` };
  }
  revalidatePath(base);
  if (s.single) return { ok: "Configurações salvas." };
  if (!id) redirect(`${base}?ok=1`);
  return { ok: `Salvo (registro ${String(saved?.id ?? id)}).` };
}

export async function deleteCrud(area: "admin" | "seller", key: string, fd: FormData) {
  const { s, sellerId, base } = await guard(area, key);
  await deleteRow(s, String(fd.get("id")), sellerId);
  revalidatePath(base);
}

export async function actionCrud(key: string, fd: FormData) {
  const { s, base } = await guard("admin", key);
  await runRowAction(s, String(fd.get("id")), Number(fd.get("action")));
  revalidatePath(base);
}
