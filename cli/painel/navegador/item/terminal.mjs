// O terminal do item: o xterm na página, ligado ao processo da máquina de quem abriu o painel.
import { $, D } from "../comum.mjs";
import { leitor } from "./documentos.mjs";
import { modal, post } from "./pedir.mjs";

// o terminal
const caixa = $("#term");
const tela = $("#term-tela");
let term = null, fit = null, ws = null;
export const medida = () => { if (!fit) montar(); caixa.classList.remove("recolhido"); try { fit.fit(); } catch { /* sem medida ainda */ } return { cols: term.cols, rows: term.rows }; };
function montar() {
  if (term || !window.Terminal) return;
  const escuro = document.documentElement.getAttribute("data-modo") === "escuro";
  term = new window.Terminal({ fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', fontSize: 13, cursorBlink: true, scrollback: 5000, allowProposedApi: false,
    theme: { background: escuro ? "#0D0E0F" : "#04202C", foreground: "#D5E3E8", cursor: "#D5E3E8" } });
  fit = new window.FitAddon.FitAddon();
  term.loadAddon(fit); term.open(tela);
  term.onData((d) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: "e", d })); });
  term.onResize(({ cols, rows }) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: "r", cols, rows })); });
  new ResizeObserver(() => { if (!caixa.classList.contains("recolhido")) try { fit.fit(); } catch { /* escondido */ } }).observe(tela);
}
const estado = (vivo, s) => {
  $("#term-ponto").classList.toggle("parado", !vivo);
  $("#term-cli").textContent = s ? (D.clis.find((c) => c.id === s.cli)?.nome ?? s.cli) : "";
  $("#term-info").textContent = s ? `${s.agente} · ${D.id}${s.modo ? ` · ${s.modo === "tui" ? "TUI" : s.modo}` : ""}${vivo ? "" : " · encerrado"}` : "";
  $("#term-recolher").hidden = !s; $("#term-expandir").hidden = !s; $("#term-encerrar").hidden = !vivo;
  caixa.dataset.estado = vivo ? "vivo" : s ? "encerrado" : "vazio";
};
export function ligar(r, pedido) {
  montar(); caixa.hidden = false; caixa.classList.remove("recolhido"); $("#term-recolher").textContent = "Recolher";
  if (!r.reanexou) term.reset();
  // o item já tinha um terminal vivo: a escolha de agora (CLI, modo) não vale até ele ser encerrado
  const outro = r.reanexou && pedido && r.sessao.ativa && (r.sessao.cli !== pedido.cli || r.sessao.modo !== pedido.modo);
  try { fit.fit(); } catch { /* sem medida */ }
  ws?.close();
  ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/terminal/ws?b=" + encodeURIComponent(r.bilhete));
  ws.binaryType = "arraybuffer";
  let sessao = r.sessao;
  ws.onopen = () => { ws.send(JSON.stringify({ t: "r", cols: term.cols, rows: term.rows })); term.focus(); };
  ws.onmessage = (e) => {
    if (typeof e.data !== "string") return term.write(new Uint8Array(e.data));
    const m = JSON.parse(e.data);
    if (m.t === "inicio") { sessao = m; estado(!m.saiu, m); if (outro) setTimeout(() => term.write("\r\n\x1b[33m[este item já tem um terminal aberto: clique em Encerrar para abrir com outra CLI ou outro modo]\x1b[0m\r\n"), 300); }
    else if (m.t === "saiu") { estado(false, sessao); term.write(`\r\n\x1b[2m[o processo terminou${m.codigo != null ? ` com o código ${m.codigo}` : ""}. Recarregue a página para ver o estado novo do item.]\x1b[0m\r\n`); }
    else if (m.t === "erro") term.write(`\r\n\x1b[31m${m.mensagem}\x1b[0m\r\n`);
  };
  ws.onclose = () => { if (caixa.dataset.estado === "vivo") { $("#term-ponto").classList.add("parado"); $("#term-info").textContent += " · desligado da página"; } };
  estado(true, sessao);
}
// expandir leva o terminal à tela cheia, com a própria barra; o fit refeito manda o tamanho novo ao PTY (onResize)
const expandir = (sim) => {
  caixa.classList.toggle("expandido", sim); $("#term-expandir").textContent = sim ? "Restaurar" : "Expandir";
  if (sim) { caixa.classList.remove("recolhido"); $("#term-recolher").textContent = "Recolher"; }
  requestAnimationFrame(() => { try { fit.fit(); term.focus(); } catch { /* sem terminal */ } });
};
export function ligarTerminal() {
  $("#term-expandir")?.addEventListener("click", () => expandir(!caixa.classList.contains("expandido")));
  // o Esc restaura quando o foco está fora da tela do terminal; dentro dela, o Esc é do agente (a TUI usa a tecla)
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && caixa?.classList.contains("expandido") && !modal.open && !leitor?.open && !tela.contains(document.activeElement)) { e.preventDefault(); expandir(false); } });
  $("#term-recolher")?.addEventListener("click", (e) => { if (caixa.classList.contains("expandido")) expandir(false); const r = caixa.classList.toggle("recolhido"); e.target.textContent = r ? "Mostrar" : "Recolher"; if (!r) try { fit.fit(); term.focus(); } catch { /* sem terminal */ } });
  $("#term-encerrar")?.addEventListener("click", () => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: "fim" })); else post("/terminal/encerrar", { id: D.id }).catch(() => {}); });
  // a página recarregada volta ao terminal que o item já tem
  if (caixa && !caixa.hidden && D.terminal.sessao && window.Terminal) post("/terminal/abrir", { id: D.id, anexar: true }).then((r) => ligar(r)).catch(() => {});
}
