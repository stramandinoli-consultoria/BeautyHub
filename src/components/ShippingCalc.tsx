"use client";
import { useState } from "react";

/** Consulta de CEP (ViaCEP). O valor final do frete é calculado no carrinho. */
export function ShippingCalc() {
  const [cep, setCep] = useState("");
  const [msg, setMsg] = useState("");
  async function check() {
    const c = cep.replace(/\D/g, "");
    if (c.length !== 8) return setMsg("Digite um CEP com 8 números.");
    setMsg("Consultando...");
    try {
      const r = await fetch(`https://viacep.com.br/ws/${c}/json/`).then((r) => r.json());
      setMsg(r.erro ? "CEP não encontrado." : `Entrega para ${r.localidade}/${r.uf}. O frete aparece no carrinho.`);
    } catch {
      setMsg("Não foi possível consultar agora.");
    }
  }
  return (
    <div className="mt-4">
      <label className="label">Calcular frete</label>
      <div className="flex gap-2">
        <input value={cep} onChange={(e) => setCep(e.target.value)} placeholder="00000-000" className="input w-40" />
        <button type="button" onClick={check} className="btn-gray">Consultar frete</button>
      </div>
      {msg && <p className="mt-1 text-xs text-gray-600">{msg}</p>}
    </div>
  );
}
