import type { Metadata } from "next";
import { Open_Sans, Poppins } from "next/font/google";
import "./globals.css";
import { getConfig, rebrand, SITE_NAME } from "@/lib/settings";

const openSans = Open_Sans({ variable: "--font-open-sans", subsets: ["latin"] });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });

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
    <html lang="pt-BR" className={`${openSans.variable} ${poppins.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
