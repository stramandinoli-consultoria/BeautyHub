import { headers } from "next/headers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CookieNotice } from "@/components/CookieNotice";
import { Logo } from "@/components/Logo";
import { getConfig, rebrand } from "@/lib/settings";
import { getCurrentUser, isAdmin } from "@/lib/auth";

/** Códigos personalizados (Preferências da Home > cabeçalho/rodapé), como no original. */
function RawCode({ html, id }: { html?: string | null; id: string }) {
  return html?.trim() ? <div id={id} hidden suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} /> : null;
}

export default async function LojaLayout({ children }: LayoutProps<"/">) {
  const { general, site } = await getConfig();
  if (general.maintenance_mode_status) {
    const path = (await headers()).get("x-pathname") ?? "";
    const user = await getCurrentUser();
    if (!isAdmin(user) && !path.startsWith("/conecte-se")) {
      return (
        <main className="bg-hub flex min-h-screen flex-1 items-center justify-center p-6 text-center text-white" data-testid="manutencao">
          <div className="max-w-xl space-y-5">
            <div className="flex justify-center"><Logo /></div>
            <h1 className="text-3xl font-bold">{rebrand(general.maintenance_mode_title) || "Em manutenção"}</h1>
            <p className="text-white/80">{rebrand(general.maintenance_mode_description) || "Voltamos em breve."}</p>
          </div>
        </main>
      );
    }
  }
  return (
    <>
      <RawCode id="codigos-cabecalho" html={general.custom_header_codes} />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      {site?.cookies_warning && <CookieNotice text={rebrand(site.cookies_warning_text) || "Usamos cookies para melhorar sua experiência."} />}
      <RawCode id="codigos-rodape" html={general.custom_footer_codes} />
    </>
  );
}
