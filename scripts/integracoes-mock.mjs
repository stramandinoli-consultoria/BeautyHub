/**
 * Simulador local das integrações externas, para testes sem credenciais reais (porta 4020):
 * frete (Melhor Envio, SuperFrete, Correios), ERP (Tiny e Bling, com OAuth) e login social (Google e Facebook).
 * Variáveis para apontar o BeautyHub para cá estão no README (seção "Testes").
 * GET /__log mostra as chamadas recebidas.
 */
import { createServer } from "node:http";

const log = [];
const send = (res, code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
const stock = { "SKU-ERP-1": 37 };

createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  let body = null;
  try { body = raw ? JSON.parse(raw) : null; } catch { body = Object.fromEntries(new URLSearchParams(raw)); }
  const url = new URL(req.url, "http://x");
  const p = url.pathname;
  if (p === "/__log") return send(res, 200, log);
  log.push({ method: req.method, path: p, query: url.search, body, auth: req.headers.authorization ?? null });
  const bearer = (req.headers.authorization ?? "").startsWith("Bearer ");

  // Frete
  if (p === "/melhorenvio/api/v2/me/shipment/calculate") return bearer ? send(res, 200, [
    { id: 1, name: "PAC", company: { name: "Correios" }, custom_price: "18.40", custom_delivery_time: 7 },
    { id: 2, name: "SEDEX", company: { name: "Correios" }, custom_price: "31.90", custom_delivery_time: 3 },
    { id: 3, name: ".Com", company: { name: "Jadlog" }, error: "Serviço indisponível" },
  ]) : send(res, 401, { message: "Unauthenticated." });
  if (p === "/superfrete/api/v0/calculator") return bearer ? send(res, 200, [{ id: 1, name: "PAC", price: 16.75, delivery_time: 8 }, { id: 17, name: "Mini Envios", price: 12.1, delivery_time: 10 }]) : send(res, 401, {});
  if (p === "/correios/token/v1/autentica/cartaopostagem") return (req.headers.authorization ?? "").startsWith("Basic ") ? send(res, 201, { token: "tok-correios", expiraEm: new Date(Date.now() + 864e5).toISOString() }) : send(res, 401, {});
  let m;
  if ((m = p.match(/^\/correios\/preco\/v1\/nacional\/(\d+)$/))) return send(res, 200, { coProduto: m[1], pcFinal: m[1] === "03220" ? "29,80" : "15,20" });
  if ((m = p.match(/^\/correios\/prazo\/v1\/nacional\/(\d+)$/))) return send(res, 200, { coProduto: m[1], prazoEntrega: m[1] === "03220" ? 2 : 6 });

  // OAuth (ERP e login social): a tela de autorização devolve direto para o redirect_uri com um código
  if (["/tiny-auth/auth", "/bling/oauth/authorize", "/google/auth", "/facebook/dialog"].includes(p)) {
    const back = new URL(url.searchParams.get("redirect_uri") ?? "http://localhost:3100/");
    back.searchParams.set("code", `code-${p.split("/")[1]}`);
    back.searchParams.set("state", url.searchParams.get("state") ?? "");
    res.writeHead(302, { Location: back.toString() }); return res.end();
  }
  if (["/tiny-auth/token", "/bling/oauth/token", "/google/token", "/facebook/token"].includes(p))
    return send(res, 200, { access_token: `at-${p.split("/")[1]}`, refresh_token: `rt-${p.split("/")[1]}`, expires_in: 14400, token_type: "Bearer" });
  if (p === "/google/userinfo") return send(res, 200, { sub: "g-1001", email: "cliente.google@exemplo.test", email_verified: true, name: "Cliente Google", given_name: "Cliente", family_name: "Google" });
  if (p === "/facebook/me") return send(res, 200, { id: "fb-2002", email: "cliente.facebook@exemplo.test", name: "Cliente Facebook", first_name: "Cliente", last_name: "Facebook" });

  // Tiny v3
  if (p === "/tiny/produtos") { const sku = url.searchParams.get("codigo"); return send(res, 200, { itens: sku ? (stock[sku] != null ? [{ id: 9001, sku, descricao: "Produto ERP", precos: { preco: 59.9 } }] : []) : [{ id: 9002, sku: "SKU-ERP-NOVO", descricao: "Máscara importada do ERP", precos: { preco: 79.9, precoPromocional: 69.9 } }] }); }
  if ((m = p.match(/^\/tiny\/estoque\/(\d+)$/))) return send(res, 200, { id: Number(m[1]), saldo: 40, disponivel: m[1] === "9001" ? stock["SKU-ERP-1"] : 5 });
  if (p === "/tiny/contatos" && req.method === "POST") return send(res, 200, { id: 501 });
  if (p === "/tiny/pedidos" && req.method === "POST") return send(res, 200, { id: 777, numeroPedido: 1 });
  // Bling v3
  if (p === "/bling/produtos") { const sku = url.searchParams.get("codigo"); return send(res, 200, { data: sku && stock[sku] != null ? [{ id: 8001, codigo: sku, nome: "Produto ERP", preco: 59.9 }] : [] }); }
  if (p === "/bling/estoques/saldos") return send(res, 200, { data: [{ produto: { id: 8001 }, saldoFisicoTotal: 40, saldoVirtualTotal: stock["SKU-ERP-1"] }] });
  if (p === "/bling/contatos" && req.method === "POST") return send(res, 201, { data: { id: 601 } });
  if (p === "/bling/pedidos/vendas" && req.method === "POST") return send(res, 201, { data: { id: 888 } });

  return send(res, 404, { error: `Rota não simulada: ${req.method} ${p}` });
}).listen(Number(process.env.PORT ?? 4020), () => console.log("Simulador de integrações em http://localhost:" + (process.env.PORT ?? 4020)));
