import Link from "next/link";
import { db } from "@/lib/db";
import { brl, dateBR } from "@/lib/format";
import { LANG_ID } from "@/lib/php";
import { imageUrl } from "@/lib/catalog";
import { StatusBadge } from "@/components/StatusBadge";
import { BoxIcon, ChatIcon, ClockIcon, HeadsetIcon, ReceiptIcon, StarIcon, StoreIcon, TrendIcon, UsersIcon, WalletIcon } from "@/components/Icons";

const TZ = "America/Sao_Paulo";
const DAYS = 14;
const dayKey = (d: Date) => d.toLocaleDateString("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit" });

/** Início do período do gráfico e dados de "agora" (página dinâmica, recalculada a cada acesso). */
function clock() {
  const now = new Date();
  const since = new Date(now.getTime() - (DAYS - 1) * 86400000);
  since.setHours(0, 0, 0, 0);
  const hour = Number(now.toLocaleString("pt-BR", { timeZone: TZ, hour: "2-digit", hour12: false }));
  return {
    since,
    greet: hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite",
    today: now.toLocaleDateString("pt-BR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }),
  };
}

export default async function AdminHome() {
  const { since, greet, today } = clock();
  const [orders, products, pending, members, latestOrders, latestTx, pendingProducts, latestReviews, latestComments, latestUsers, tickets, shopReq, paid, recent, sellers] = await Promise.all([
    db.orders.count(), db.products.count({ where: { is_deleted: false, is_draft: false } }),
    db.products.count({ where: { status: false, is_deleted: false, is_draft: false, is_rejected: false } }), db.users.count(),
    db.orders.findMany({ orderBy: { id: "desc" }, take: 7 }), db.transactions.findMany({ orderBy: { id: "desc" }, take: 7 }),
    db.products.findMany({ where: { status: false, is_deleted: false, is_draft: false, is_rejected: false }, include: { details: { where: { lang_id: LANG_ID } }, images: { where: { is_main: true }, take: 1 } }, orderBy: { id: "desc" }, take: 6 }),
    db.reviews.findMany({ orderBy: { id: "desc" }, take: 5 }), db.comments.findMany({ orderBy: { id: "desc" }, take: 5 }),
    db.users.findMany({ orderBy: { id: "desc" }, take: 6 }), db.support_tickets.count({ where: { status: 1 } }), db.users.count({ where: { is_active_shop_request: true } }),
    db.orders.findMany({ where: { payment_status: "payment_received" }, select: { price_total: true } }),
    db.orders.findMany({ where: { created_at: { gte: since } }, select: { created_at: true, price_total: true, payment_status: true } }),
    db.users.count({ where: { role_id: 2 } }),
  ]);
  const buyers = await db.users.findMany({ where: { id: { in: latestOrders.map((o) => o.buyer_id) } }, select: { id: true, username: true } });

  const series = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(since.getTime() + i * 86400000);
    return { key: dayKey(d), weekday: d.toLocaleDateString("pt-BR", { timeZone: TZ, weekday: "short" }).replace(".", ""), count: 0, paid: 0 };
  });
  for (const o of recent) {
    const s = o.created_at && series.find((x) => x.key === dayKey(o.created_at!));
    if (!s) continue;
    s.count++;
    if (o.payment_status === "payment_received") s.paid++;
  }
  const max = Math.max(1, ...series.map((s) => s.count));
  const recentTotal = recent.reduce((a, o) => a + (Number(o.price_total) || 0), 0);
  // price_total é texto em centavos (como no banco original).
  const revenue = paid.reduce((a, o) => a + (Number(o.price_total) || 0), 0);
  const conversion = orders ? Math.round((paid.length / orders) * 100) : 0;
  const ticket = paid.length ? revenue / paid.length : 0;

  const kpis = [
    { label: "Faturamento pago", value: brl(revenue), hint: `${paid.length} pedidos pagos`, href: "/admin/pedidos?pagamento=payment_received", Icon: WalletIcon, tone: "from-violet-500 to-fuchsia-500" },
    { label: "Pedidos", value: orders.toLocaleString("pt-BR"), hint: `${conversion}% com pagamento confirmado`, href: "/admin/pedidos", Icon: ReceiptIcon, tone: "from-sky-500 to-indigo-500" },
    { label: "Ticket médio", value: brl(ticket), hint: "entre pedidos pagos", href: "/admin/pedidos?pagamento=payment_received", Icon: TrendIcon, tone: "from-emerald-500 to-teal-500" },
    { label: "Produtos ativos", value: products.toLocaleString("pt-BR"), hint: `${sellers} lojas vendendo`, href: "/admin/produtos", Icon: BoxIcon, tone: "from-amber-500 to-orange-500" },
  ];
  const alerts = [
    { label: "Produtos aguardando aprovação", n: pending, href: "/admin/produtos?lista=pendentes", Icon: ClockIcon },
    { label: "Chamados abertos", n: tickets, href: "/admin/chamados", Icon: HeadsetIcon },
    { label: "Pedidos de abertura de loja", n: shopReq, href: "/admin/t/solicitacoes-loja", Icon: StoreIcon },
    { label: "Membros cadastrados", n: members, href: "/admin/t/usuarios", Icon: UsersIcon },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* Boas-vindas */}
      <section className="relative overflow-hidden rounded-3xl bg-hub px-6 py-7 text-white shadow-xl shadow-brand/20 md:px-8">
        <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute bottom-0 right-40 h-40 w-40 rounded-full bg-accent/40 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm text-white/70 first-letter:uppercase">{today}</p>
            <h1 className="mt-1 font-display text-2xl font-semibold md:text-3xl">{greet}! Aqui está o resumo do marketplace.</h1>
            <p className="mt-2 max-w-xl text-sm text-white/75">
              Nos últimos {DAYS} dias foram <b className="text-white">{recent.length} pedidos</b>, somando <b className="text-white">{brl(recentTotal)}</b>.
              {pending > 0 && <> Há <b className="text-white">{pending} produtos</b> esperando sua aprovação.</>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/produtos?lista=pendentes" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-dark shadow-sm transition hover:bg-white/90">Revisar produtos</Link>
            <Link href="/admin/pedidos" className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20">Ver pedidos</Link>
          </div>
        </div>
      </section>

      {/* Indicadores */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, hint, href, Icon, tone }) => (
          <Link key={label} href={href} className="group relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgb(15_23_42/0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-20px_rgb(15_23_42/0.35)]">
            <div className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${tone} opacity-10 transition group-hover:opacity-20`} />
            <div className="flex items-start justify-between">
              <span className="text-[13px] font-medium text-slate-500">{label}</span>
              <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${tone} text-white shadow-md`}><Icon className="h-5 w-5" /></span>
            </div>
            <div className="mt-3 font-display text-[26px] font-semibold tracking-tight text-ink">{value}</div>
            <div className="mt-1 text-xs text-slate-500">{hint}</div>
          </Link>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        {/* Gráfico de pedidos */}
        <div className="card xl:col-span-2">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2>Pedidos nos últimos {DAYS} dias</h2>
              <p className="text-xs text-slate-500">Total de pedidos por dia; a parte mais escura são os pagos.</p>
            </div>
            <div className="flex gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand" />Pagos</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand/25" />Aguardando</span>
            </div>
          </div>
          <div className="flex h-64 items-end gap-1.5 sm:gap-2.5">
            {series.map((s) => (
              <div key={s.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="relative flex w-full flex-1 items-end justify-center">
                  <div className="pointer-events-none absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11px] text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                    {s.key}: {s.count} pedido{s.count === 1 ? "" : "s"} · {s.paid} pago{s.paid === 1 ? "" : "s"}
                  </div>
                  <div className="flex w-full max-w-9 flex-col justify-end overflow-hidden rounded-t-lg bg-brand/20 transition group-hover:bg-brand/30" style={{ height: `${Math.max(s.count ? 6 : 2, (s.count / max) * 100)}%` }}>
                    <div className="w-full bg-gradient-to-t from-brand-dark to-brand" style={{ height: s.count ? `${(s.paid / s.count) * 100}%` : 0 }} />
                  </div>
                </div>
                <div className="text-center leading-tight">
                  <div className="text-[10.5px] font-medium text-slate-600">{s.key.slice(0, 2)}</div>
                  <div className="text-[10px] capitalize text-slate-400">{s.weekday}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pendências */}
        <div className="card">
          <h2 className="mb-1">Precisa de atenção</h2>
          <p className="mb-4 text-xs text-slate-500">Atalhos para o que está esperando por você.</p>
          <div className="space-y-2">
            {alerts.map(({ label, n, href, Icon }) => (
              <Link key={label} href={href} className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-brand/30 hover:bg-brand-light/40">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-white group-hover:text-brand"><Icon className="h-5 w-5" /></span>
                <span className="flex-1 text-sm font-medium text-slate-700">{label}</span>
                <span className={`min-w-9 rounded-full px-2.5 py-1 text-center text-xs font-bold ${n > 0 && label !== "Membros cadastrados" ? "bg-accent/10 text-accent" : "bg-slate-100 text-slate-500"}`}>{n}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        {/* Últimos pedidos */}
        <div className="card xl:col-span-2">
          <div className="mb-4 flex items-center justify-between"><h2>Últimos pedidos</h2><Link href="/admin/pedidos" className="text-sm font-medium text-brand hover:underline">Ver todos →</Link></div>
          <div className="-mx-2 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Pagamento</th><th>Data</th></tr></thead>
              <tbody>
                {latestOrders.map((o) => {
                  const b = buyers.find((u) => u.id === o.buyer_id);
                  return (
                    <tr key={o.id}>
                      <td><Link href={`/admin/pedidos/${o.id}`} className="text-brand">#{String(o.order_number)}</Link></td>
                      <td>{o.buyer_type === "guest" ? <span className="text-slate-400">Convidado</span> : b?.username ?? "—"}</td>
                      <td className="font-semibold text-ink">{brl(o.price_total)}</td>
                      <td><StatusBadge status={o.payment_status} /></td>
                      <td className="text-slate-500">{dateBR(o.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Últimos membros */}
        <div className="card">
          <div className="mb-4 flex items-center justify-between"><h2>Novos membros</h2><Link href="/admin/t/usuarios" className="text-sm font-medium text-brand hover:underline">Ver todos →</Link></div>
          <ul className="space-y-3">
            {latestUsers.map((u) => {
              const name = u.username || `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || `#${u.id}`;
              const role = u.role_id === 1 ? { t: "Admin", c: "bg-violet-50 text-violet-700" } : u.role_id === 2 ? { t: "Vendedor", c: "bg-sky-50 text-sky-700" } : { t: "Cliente", c: "bg-slate-100 text-slate-600" };
              return (
                <li key={u.id} className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 text-xs font-bold uppercase text-slate-600">{name.slice(0, 2)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-800">{name}</span>
                    <span className="block text-xs text-slate-400">{dateBR(u.created_at)}</span>
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${role.c}`}>{role.t}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        {/* Produtos pendentes */}
        <div className="card xl:col-span-2">
          <div className="mb-4 flex items-center justify-between"><h2>Produtos aguardando aprovação</h2><Link href="/admin/produtos?lista=pendentes" className="text-sm font-medium text-brand hover:underline">Ver todos →</Link></div>
          {pendingProducts.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {pendingProducts.map((p) => {
                const img = p.images[0] ? imageUrl(p.images[0], "small") : null;
                return (
                  <Link key={String(p.id)} href={`/admin/produtos/${p.id}`} className="group flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 transition hover:border-brand/30 hover:bg-brand-light/30">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {img ? <img src={img} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-slate-100" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400"><BoxIcon /></span>}
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm font-medium text-slate-800 group-hover:text-brand">{p.details[0]?.title ?? "(sem título)"}</span>
                      <span className="mt-0.5 block text-xs text-slate-400">{dateBR(p.created_at)}</span>
                    </span>
                    <span className="text-sm font-semibold text-ink">{brl(p.price)}</span>
                  </Link>
                );
              })}
            </div>
          ) : <Empty text="Nenhum produto esperando aprovação." />}
        </div>

        {/* Últimas transações */}
        <div className="card">
          <div className="mb-4 flex items-center justify-between"><h2>Últimas transações</h2><Link href="/admin/t/transacoes" className="text-sm font-medium text-brand hover:underline">Ver todas →</Link></div>
          <ul className="divide-y divide-slate-100">
            {latestTx.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"><WalletIcon className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-800">{t.payment_method}</span>
                  <span className="block text-xs text-slate-400">{dateBR(t.created_at)}</span>
                </span>
                <span className="text-right">
                  <span className="block text-sm font-semibold text-ink">{brl(t.payment_amount)}</span>
                  <StatusBadge status={t.payment_status} />
                </span>
              </li>
            ))}
          </ul>
          {!latestTx.length && <Empty text="Nenhuma transação ainda." />}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-4 flex items-center gap-2"><StarIcon className="h-4 w-4 text-amber-500" /> Últimas avaliações</h2>
          {latestReviews.length ? latestReviews.map((r) => (
            <div key={r.id} className="border-b border-slate-100 py-2.5 last:border-0">
              <div className="text-sm text-amber-500">{"★".repeat(r.rating ?? 0)}<span className="text-slate-200">{"★".repeat(Math.max(0, 5 - (r.rating ?? 0)))}</span></div>
              <p className="text-sm text-slate-600">{r.review}</p>
            </div>
          )) : <Empty text="Nenhuma avaliação recebida ainda." />}
        </div>
        <div className="card">
          <h2 className="mb-4 flex items-center gap-2"><ChatIcon className="h-4 w-4 text-sky-500" /> Últimos comentários</h2>
          {latestComments.length ? latestComments.map((c) => (
            <div key={c.id} className="border-b border-slate-100 py-2.5 last:border-0 text-sm"><b className="text-slate-800">{c.name}</b> <span className="text-slate-600">{c.comment}</span></div>
          )) : <Empty text="Nenhum comentário ainda." />}
        </div>
      </section>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-sm text-slate-400">{text}</div>;
}
