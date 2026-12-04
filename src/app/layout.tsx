import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { getConfig, rebrand, SITE_NAME } from "@/lib/settings";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getConfig();
  return {
    title: { default: rebrand(site?.site_title) || SITE_NAME, template: `%s - ${SITE_NAME}` },
    description: rebrand(site?.site_description),
    keywords: rebrand(site?.keywords),
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
