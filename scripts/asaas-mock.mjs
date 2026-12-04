/**
 * Simulador local da API v3 do Asaas, para testes sem chave real.
 * Responde aos mesmos caminhos usados pelo BeautyHub: /customers, /payments, /payments/:id/pixQrCode,
 * /payments/:id/refund, /accounts e /transfers. Guarda tudo em memória.
 * Uso: node scripts/asaas-mock.mjs  (porta 4010) e no .env: ASAAS_BASE_URL=http://localhost:4010/v3, ASAAS_API_KEY=mock
 * GET /__log mostra as chamadas recebidas (para conferir split, valores etc.).
 */
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

const PNG_1x1 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
const state = { customers: [], payments: new Map(), accounts: [], transfers: [], log: [] };
const send = (res, code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };

createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : null;
  const url = new URL(req.url, "http://x");
  const p = url.pathname.replace(/^\/v3/, "");
  if (p === "/__log") return send(res, 200, state.log);
  state.log.push({ method: req.method, path: p, body });
  if (!req.headers.access_token) return send(res, 401, { errors: [{ description: "access_token ausente" }] });

  if (p === "/customers" && req.method === "GET") return send(res, 200, { data: state.customers.filter((c) => c.cpfCnpj === url.searchParams.get("cpfCnpj")) });
  if (p === "/customers" && req.method === "POST") { const c = { id: `cus_${randomUUID().slice(0, 12)}`, ...body }; state.customers.push(c); return send(res, 200, c); }
  if (p === "/payments" && req.method === "POST") {
    if (!body.value || body.value <= 0) return send(res, 400, { errors: [{ description: "Valor inválido" }] });
    const id = `pay_${randomUUID().slice(0, 12)}`;
    const pay = { id, status: "PENDING", value: body.value, netValue: body.value, billingType: body.billingType, externalReference: body.externalReference, split: body.split,
      invoiceUrl: `https://sandbox.asaas.com/i/${id}`, bankSlipUrl: body.billingType === "BOLETO" ? `https://sandbox.asaas.com/b/pdf/${id}` : null };
    state.payments.set(id, pay);
    return send(res, 200, pay);
  }
  let m;
  if ((m = p.match(/^\/payments\/([^/]+)$/)) && req.method === "GET") { const pay = state.payments.get(m[1]); return pay ? send(res, 200, pay) : send(res, 404, { errors: [{ description: "não encontrado" }] }); }
  if ((m = p.match(/^\/payments\/([^/]+)\/pixQrCode$/))) return send(res, 200, { encodedImage: PNG_1x1, payload: `00020126580014br.gov.bcb.pix0136${m[1]}5204000053039865802BR`, expirationDate: "2099-12-31 23:59:59" });
  if ((m = p.match(/^\/payments\/([^/]+)\/refund$/))) { const pay = state.payments.get(m[1]); if (pay) pay.status = "REFUNDED"; return send(res, 200, pay ?? {}); }
  if (p === "/accounts" && req.method === "POST") { const a = { id: `acc_${randomUUID().slice(0, 12)}`, walletId: randomUUID(), ...body }; state.accounts.push(a); return send(res, 200, a); }
  if (p === "/transfers" && req.method === "POST") { const t = { id: `tra_${randomUUID().slice(0, 12)}`, status: "DONE", ...body }; state.transfers.push(t); return send(res, 200, t); }
  return send(res, 404, { errors: [{ description: `Rota não simulada: ${req.method} ${p}` }] });
}).listen(Number(process.env.PORT ?? 4010), () => console.log("Simulador Asaas em http://localhost:" + (process.env.PORT ?? 4010)));
