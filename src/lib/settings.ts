import { cache } from "react";
import { db } from "@/lib/db";

export const DEFAULT_SETTINGS = {
  siteName: "Hair Brasil Shop",
  siteTitle: "Hair Brasil Shop - Marketplace de beleza",
  siteDescription: "Marketplace B2B2C de cosméticos, estética e beleza.",
  contactEmail: "contato@hairbrasilshop.com.br",
  contactPhone: "",
  contactAddress: "São Paulo - SP",
  companyInfo: "",
  instagramUrl: "",
  facebookUrl: "",
  tiktokUrl: "",
  youtubeUrl: "",
  whatsappUrl: "",
  commissionRate: "10",
  flatShipping: "19.90",
  freeShippingAbove: "199",
  requireProductApproval: "1",
  guestCheckout: "0",
  cookiesWarning: "1",
  primaryColor: "#b0175b",
};
export type Settings = typeof DEFAULT_SETTINGS;

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.setting.findMany();
  const s: Settings = { ...DEFAULT_SETTINGS };
  for (const r of rows) if (r.key in s) (s as Record<string, string>)[r.key] = r.value;
  return s;
});

export async function saveSettings(values: Partial<Settings>) {
  await db.$transaction(
    Object.entries(values).map(([key, value]) =>
      db.setting.upsert({ where: { key }, create: { key, value: String(value) }, update: { value: String(value) } }),
    ),
  );
}
