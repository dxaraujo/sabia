// A sala da cerimônia: quem está na página, o estado que o servidor manda e o envio do que a pessoa faz.
import { $, D, TOKEN } from "../comum.mjs";

export const RETRO = D.modo === "retrospective", AP = !!D.apresentador, LEITURA = !!D.leitura, PONTOS = ["positivo", "negativo", "melhoria"];
export const CHAVE = "sabia-cerimonia-nome";
const nomeGuardado = () => { try { return localStorage.getItem(CHAVE) || null; } catch { return null; } };
/** O estado da cerimônia na visão desta pessoa, o nome dela e a ordem dos pontos. */
export const sala = { estado: D.estado, nome: nomeGuardado(), ordem: "votos" };
let aoMudar = () => {};
/** O que fazer quando o estado muda (a página redesenha). */
export const quandoMudar = (f) => { aoMudar = f; };
let tAviso;
let vivo = null;

export function aviso(texto, erro) {
  const a = $("#aviso"); a.textContent = texto; a.classList.toggle("erro", !!erro);
  clearTimeout(tAviso); if (texto) tAviso = setTimeout(() => { a.textContent = ""; }, 6000);
}
export async function enviar(acao) {
  try {
    const r = await fetch("acao", { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": TOKEN }, body: JSON.stringify({ ...acao, nome: sala.nome }) });
    const j = await r.json();
    if (!r.ok) { aviso(j.erro || "não deu para gravar", true); return null; }
    if (j.estado) { sala.estado = j.estado; aoMudar(); }
    return j;
  } catch { aviso("sem resposta do servidor da cerimônia", true); return null; }
}
export function exigeNome() {
  if (sala.nome) return true;
  aviso("Entre com o seu nome para participar", true); $("#nome")?.focus(); return false;
}
// os popups: abrem sem erro; a ação que o servidor recusa mostra o motivo dentro deles
export const abrir = (dlg) => { dlg.querySelector(".erro").hidden = true; dlg.showModal(); };
export async function noModal(dlg, acao) {
  const erro = dlg.querySelector(".erro"), botao = dlg.querySelector('[type="submit"]');
  botao.disabled = true;
  const r = await enviar(acao);
  botao.disabled = false;
  if (r) dlg.close(); else { erro.textContent = $("#aviso").textContent; erro.hidden = false; }
  return r;
}
// o /vivo traz a visão desta pessoa a cada mudança de qualquer um: reabre quando o nome muda, porque o que ela pode
// ver depende de quem ela é; se o servidor fecha (Ctrl+C), a página avisa
export function conectar() {
  if (vivo) vivo.close();
  vivo = new EventSource(`vivo${sala.nome ? `?nome=${encodeURIComponent(sala.nome)}` : ""}`);
  vivo.onmessage = (e) => { try { sala.estado = JSON.parse(e.data); aoMudar(); } catch {} };
  vivo.onerror = () => { $("#fora").hidden = false; };
  vivo.onopen = () => { if (!$("#fora").hidden) location.reload(); };
}
