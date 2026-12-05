"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { CONFIG_PAGES } from "@/lib/admin-config";
import { saveConfig } from "@/lib/admin-config-store";
import type { FormState } from "@/components/ActionForm";

export async function saveConfigAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const key = String(fd.get("__page") ?? ""), tab = String(fd.get("__tab") ?? "");
  const page = CONFIG_PAGES[key];
  if (!page) return { error: "Tela inválida." };
  try {
    await saveConfig(page, tab, fd, Number(fd.get("__lang")) || 2);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro ao salvar." };
  }
  revalidatePath("/", "layout");
  return { ok: "Alterações salvas com sucesso!" };
}
