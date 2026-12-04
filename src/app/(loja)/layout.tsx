import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CookieNotice } from "@/components/CookieNotice";
import { getConfig, rebrand } from "@/lib/settings";

export default async function LojaLayout({ children }: LayoutProps<"/">) {
  const { site } = await getConfig();
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      {site?.cookies_warning && <CookieNotice text={rebrand(site.cookies_warning_text) || "Usamos cookies para melhorar sua experiência."} />}
    </>
  );
}
