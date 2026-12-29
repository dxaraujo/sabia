// O próximo passo do item: abrir o agente no terminal, liberar o impedido, habilitar o terminal e as ações sem agente.
import { $, D } from "../comum.mjs";
import { ICONE, blocoComando, cabecalho, fechar, guardar, ler, modal, post } from "./pedir.mjs";
import { ligar, medida } from "./terminal.mjs";
import { dataBr, esc } from "../texto.mjs";
import { abrirTransicao } from "../transicoes.mjs";

const passoDe = (caso) => [D.passo, ...D.passo.alternativas].find((p) => p.caso === caso);
// liberar o item impedido: a mesma ação do quadro, pelo /acao
function abrirLiberar() {
  const m = D.motivo;
  modal.innerHTML = `<form method="dialog">${cabecalho("Liberar o item", `Liberar ${D.id}`, `<p class="sub">${esc(D.titulo)}</p>`)}<p class="nota">${esc(m?.texto ?? "sem motivo registrado")}${m?.por ? ` · por ${esc(m.por)}` : ""}${m?.desde ? ` · desde ${dataBr(m.desde)}` : ""}${m?.ate ? ` · até ${dataBr(m.ate)}` : ""}`
    + `</p><p>O item volta para <b>${esc(m?.de ?? "o status anterior")}</b>. O quadro grava o backlog.md na branch base, com commit e push.</p><p class="erro" role="alert" hidden></p><div class="botoes"><button type="button" class="btn" data-fechar>Voltar</button><button type="button" class="btn pri" id="gravar">Gravar e enviar</button></div></form>`;
  modal.showModal();
  $("#gravar").addEventListener("click", async (e) => {
    e.target.disabled = true;
    try { await post(`${D.base}/acao`, { tipo: "liberar", id: D.id }); location.reload(); }
    catch (err) { const p = modal.querySelector(".erro"); p.textContent = err.message; p.hidden = false; e.target.disabled = false; }
  });
}
// o disparo: a CLI, o modo, o comando que o servidor monta e, se o fluxo troca a branch da pasta, o aviso
function abrirDisparo(p) {
  const clis = D.clis.filter((c) => p.clis.includes(c.id));
  let cli = clis.some((c) => c.id === ler("cli")) ? ler("cli") : clis[0].id;
  let modo = D.modos.escolher && D.modos.lista.includes(ler("modo-cli")) ? ler("modo-cli") : null;
  const modoDe = () => modo ?? D.modos.padrao[cli];
  const base = D.pasta.base ?? "branch base";
  const nomeModo = (m) => (m === "tui" ? "TUI" : "simples");
  modal.innerHTML = '<form method="dialog">'
    + cabecalho("Abrir o agente", p.rotulo, `<p class="sub" data-fluxo="${esc(p.fluxo)}"><span class="id">${esc(D.id)}</span> · ${esc(D.titulo)}${p.cabe && p.cabe.texto ? `<span class="cabe">${esc(p.cabe.texto)}</span>` : ""}</p>`)
    + (clis.length > 1 ? `<fieldset><legend class="rot">Abrir com</legend><div class="cli" role="radiogroup">${clis.map((c) => `<label><input type="radio" name="cli" value="${esc(c.id)}"${c.id === cli ? " checked" : ""}><b>${esc(c.nome)}</b><span>${c.id === ler("cli") ? "a última usada aqui" : "no terminal desta página"}</span><i aria-hidden="true"></i></label>`).join("")}</div></fieldset>` : "")
    + (D.modos.escolher ? `<fieldset><legend class="rot">Modo</legend><div class="seg" role="group" aria-label="Modo da CLI">${D.modos.lista.map((m) => `<button type="button" data-modo-cli="${m}">${nomeModo(m)}</button>`).join("")}</div></fieldset>` : "")
    + (p.troca_branch ? `<div class="alerta" role="note">${ICONE.alerta}<b>A pasta do projeto vai trocar de branch</b><span>O agente passa a pasta para a branch do item. Até ela voltar à <code>${esc(base)}</code>, o quadro deixa de gravar e mostra o estado daquela branch.</span></div>` : "")
    + '<p class="nota">Roda na sua máquina, na pasta do projeto, como se você tivesse aberto a CLI, e o agente já recebe o pedido deste item.</p><p class="erro" role="alert" hidden></p>'
    + `<div class="botoes"><button type="button" class="btn" data-fechar>Voltar</button><button type="button" class="btn pri" id="abrir" autofocus>${ICONE.play}Abrir no terminal</button></div></form>`;
  const desenha = () => {
    modal.querySelectorAll("[data-modo-cli]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modoCli === modoDe())));
  };
  modal.querySelectorAll('input[name="cli"]').forEach((i) => i.addEventListener("change", () => { cli = i.value; desenha(); }));
  modal.querySelectorAll("[data-modo-cli]").forEach((b) => b.addEventListener("click", () => { modo = b.dataset.modoCli; desenha(); }));
  $("#abrir").addEventListener("click", async (e) => {
    const botao = e.currentTarget;
    botao.disabled = true;
    try {
      guardar("cli", cli); if (D.modos.escolher) guardar("modo-cli", modoDe());
      const t = medida();
      const r = await post("/terminal/abrir", { id: D.id, caso: p.caso, cli, modo: modoDe(), cols: t.cols, rows: t.rows });
      fechar(); ligar(r, { cli, modo: modoDe() });
    } catch (err) { const el = modal.querySelector(".erro"); el.textContent = err.message; el.hidden = false; botao.disabled = false; }
  });
  desenha(); modal.showModal();
}
// sem o node-pty: o que falta e como habilitar (o Sabiá não instala)
function abrirHabilitar() {
  const t = D.terminal, linux = D.plataforma === "linux";
  const passo = (titulo, corpo) => `<li><div><b>${titulo}</b>${corpo}</div></li>`;
  modal.innerHTML = `<form method="dialog">${cabecalho("Terminal da página", "Como habilitar o terminal", '<p class="sub">O botão do próximo passo abre o agente num terminal aqui na página. Para isso, a sua máquina precisa do <code>node-pty</code>, que o Sabiá não instala.</p>')}`
    + `<div class="alerta" role="note">${ICONE.alerta}<b>${esc(D.motivos_pty[t.motivo] ?? "O terminal não está disponível.")}</b><span>${t.detalhe && t.motivo !== "nao-encontrado" ? `${esc(t.detalhe.replace(/\.$/, ""))}. ` : ""}${t.de_onde ? `Em ${esc(t.de_onde)}.` : "Procurado no projeto, no npm global e na variável <code>SABIA_NODE_PTY</code>."}</span></div>`
    + '<ol class="passos">'
    + (t.comando_chmod ? passo("Dê a permissão de execução", `<span>O npm instalou o pacote sem o bit de execução do <code>spawn-helper</code>. Rode no seu terminal:</span>${blocoComando("Terminal", t.comando_chmod)}`) : "")
    + passo("Instale o node-pty", `<span>Rode no seu terminal:</span>${blocoComando("Terminal", "npm i -g node-pty")}`
      + (linux ? `<span class="extra">No Linux e no WSL ele é compilado na instalação (precisa de Python, make e g++; com os scripts bloqueados pelo npm: <code>npm i -g --allow-scripts=node-pty node-pty</code>). Sem compilar, serve o pacote com o binário pronto:</span>${blocoComando("Terminal", "npm i -g @lydell/node-pty@1.1.0")}`
        : '<span class="extra">No Linux e no WSL ele é compilado na instalação; sem compilar, serve o <code>@lydell/node-pty</code>.</span>'))
    + passo("Volte aqui", "<span>Não precisa reiniciar o quadro: clique em Verificar de novo.</span>")
    + "</ol>"
    + '<p class="nota">Instalação e problemas: <a href="https://github.com/microsoft/node-pty" target="_blank" rel="noopener">github.com/microsoft/node-pty</a>. Para usar um node-pty de outra pasta, aponte a variável <code>SABIA_NODE_PTY</code> para ela.</p><p class="erro" role="alert" hidden></p>'
    + '<div class="botoes"><button type="button" class="btn" data-fechar>Fechar</button><button type="button" class="btn pri" id="verificar" autofocus>Verificar de novo</button></div></form>';
  modal.showModal();
  $("#verificar").addEventListener("click", async (e) => {
    e.target.disabled = true;
    const el = modal.querySelector(".erro");
    try {
      const j = await (await fetch(`/item/${encodeURIComponent(D.id)}/dados.json?verificar=1`)).json();
      if (j.terminal?.disponivel) return location.reload();
      el.textContent = `Ainda não: ${D.motivos_pty[j.terminal?.motivo] ?? "o terminal não está disponível."}${j.terminal?.detalhe ? ` ${j.terminal.detalhe.replace(/\.$/, "")}.` : ""}`; el.hidden = false;
    } catch (err) { el.textContent = err.message; el.hidden = false; }
    e.target.disabled = false;
  });
}
const disparar = (caso) => { const p = passoDe(caso); if (!p || !p.dispara.ok) return; if (p.acao === "liberar") abrirLiberar(); else abrirDisparo(p); };
export function ligarPasso() {
  modal.addEventListener("click", async (e) => {
    if (e.target.closest("[data-fechar]")) return fechar();
    const b = e.target.closest("[data-copiar]");
    if (!b) return;
    const texto = b.closest(".comando").querySelector("pre").textContent, rot = b.querySelector("span");
    try { await navigator.clipboard.writeText(texto); rot.textContent = "Copiado"; } catch { rot.textContent = "Selecione e copie"; }
    setTimeout(() => { rot.textContent = "Copiar"; }, 2000);
  });
  $("#proximo")?.addEventListener("click", (e) => disparar(e.currentTarget.dataset.caso));
  // as ações sem agente: o mesmo diálogo do quadro
  document.querySelectorAll("[data-transicao]").forEach((b) => b.addEventListener("click", () => {
    const t = D.transicoes.find((x) => x.tipo === b.dataset.transicao);
    abrirTransicao(t.tipo, D.item, { base: D.base, hoje: D.hoje, rotulo: t.rotulo, alerta: t.alerta, pessoas: D.pessoas, epicos: D.epicos, sprint: D.sprint, trabalho: D.trabalho, usuario: D.usuario,
      nomeDe: (s) => (s === "em-andamento" ? D.grupo : D.colunas[s] ?? s) });
  }));
  $("#habilitar")?.addEventListener("click", abrirHabilitar);
  $("#copiar-cmd")?.addEventListener("click", async (e) => {
    const cmds = D.passo.comandos, cli = cmds[ler("cli")] ? ler("cli") : Object.keys(cmds)[0], texto = cmds[cli][D.modos.padrao[cli]];
    try { await navigator.clipboard.writeText(texto); e.target.textContent = "Copiado"; } catch { prompt("Copie o comando:", texto); }
  });
  const alt = $("#alternativas");
  if (alt) {
    alt.addEventListener("beforetoggle", (e) => { if (e.newState !== "open") return; const r = $("#outras").getBoundingClientRect(); alt.style.top = r.bottom + 6 + "px"; alt.style.left = "auto"; alt.style.right = `${document.documentElement.clientWidth - r.right}px`; });
    alt.addEventListener("click", (e) => { const b = e.target.closest("[data-caso]"); if (b && !b.disabled) { alt.hidePopover(); disparar(b.dataset.caso); } });
  }
}
