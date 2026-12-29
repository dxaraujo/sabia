// O que as partes da página do item dividem: a escolha guardada no navegador, o pedido ao servidor e as peças dos diálogos.
import { $, TOKEN } from "../comum.mjs";
import { esc, svg } from "../texto.mjs";

export const ler = (k) => { try { return localStorage.getItem(`sabia-${k}`); } catch { return null; } };
export const guardar = (k, v) => { try { localStorage.setItem(`sabia-${k}`, v); } catch { /* sem armazenamento */ } };
export const modal = $("#modal");
export const post = async (rota, corpo) => {
  const r = await fetch(rota, { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": TOKEN }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.erro) throw new Error(j.erro || `o pedido falhou (${r.status})`);
  return j;
};

export const ICONE = {
  play: svg('<path d="m7 5 12 7-12 7z"/>'),
  copiar: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>'),
  alerta: svg('<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.1"/>'),
  terminal: svg('<path d="m5 8 4 4-4 4M12 16h7"/>'),
};
// o bloco de comando: a barra com o rótulo e o copiar; o que se copia é o texto do <pre>, sem o "$ "
export const blocoComando = (rotulo, texto, id) => `<div class="comando"><div class="comando-cab">${ICONE.terminal}<span>${esc(rotulo)}</span><button type="button" data-copiar>${ICONE.copiar}<span>Copiar</span></button></div><pre${id ? ` id="${id}"` : ""}>${esc(texto)}</pre></div>`;
export const cabecalho = (sobre, titulo, sub) => `<div class="cab-d"><span class="rot">${esc(sobre)}</span><h2 id="modal-titulo">${esc(titulo)}</h2>${sub ?? ""}</div>`;
export const fechar = () => modal.close();
