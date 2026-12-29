#!/usr/bin/env node
// A linha de comando do Sabiá: a tabela dos comandos e o `main`. Cada comando está em `comandos/`, e a regra que ele usa, na
// pasta do assunto dela.
//
// Para incluir um comando:
//   1. a função, no arquivo do assunto em `comandos/`, e a entrada na tabela do grupo dela (os COMANDOS_*) ou em COMANDOS;
//   2. a ajuda, em `comandos/ajuda.mjs`, e as opções que ele aceita, em `comandos/argumentos.mjs`;
//   3. se ele devolve o código de saída (0, 1, 2 ou 3), o nome em COM_CODIGO;
//   4. o teste, no `<assunto>.test.mjs` ou em `sabia.test.mjs`, e a linha no README.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { foraDaVersao } from "./projeto/framework.mjs";
import { COMANDOS_GRAVAR } from "./acoes/gravar-na-base.mjs";
import { COMANDOS_REQUISITOS } from "./requisitos/requisitos.mjs";
import { COMANDOS_LOOP } from "./situacao/loop.mjs";
import { Cancelado, agora, ctx, hoje, quadro, raizDe } from "./comandos/contexto.mjs";
import { instalar } from "./comandos/instalar.mjs";
import { atualizar } from "./comandos/atualizar.mjs";
import { desinstalar } from "./comandos/desinstalar.mjs";
import { COMANDOS_PLANEJAMENTO } from "./comandos/planejamento.mjs";
import { COMANDOS_TOOLKITS } from "./comandos/toolkits/index.mjs";
import { COMANDOS_EQUIPES } from "./comandos/equipes.mjs";
import { COMANDOS_REPOS } from "./comandos/repos.mjs";
import { COMANDOS_PAGINAS } from "./comandos/paginas.mjs";
import { COMANDOS_REVERSA } from "./comandos/reversa.mjs";
import { COMANDOS_FLUXOS } from "./comandos/fluxos.mjs";
import { VERSAO } from "./comandos/versao.mjs";
import { BANNER } from "./comandos/passaro.mjs";
import { AJUDA, ajudaDe } from "./comandos/ajuda.mjs";
import { lerArgs } from "./comandos/argumentos.mjs";

/** Os comandos em grupo (`sabia <grupo> <o quê>`) e o que cada um faz sem o segundo nome. */
const GRUPOS = { toolkits: "listar", equipes: "listar", repos: "listar", planejamento: "conferir", loop: "mostrar", reversa: "inventario", gravar: "preparar", requisitos: "situacao" };
const APELIDOS = { toolkit: "toolkits", ls: "listar", i: "instalar", rm: "remover" };
// os únicos que rodam no projeto de outra versão
const SEM_TRAVA = new Set(["instalar", "atualizar", "desinstalar"]);
/** Os que devolvem código de saída próprio, além do 0 e do 1 do erro: equipe e perfil (2 = sem o perfil ou pergunte), a
 *  conferência do planejamento (1 = falta algo), o skills validar (1 = description acima do limite), o cronograma e o projeto
 *  (1 = precedência ou rascunho com erro), a cobertura e o mapa do legado (1 = falta regra ou dono), a grade (1 = casa vazia
 *  ou regra sem casa) e o loop (3 = o disjuntor parou). */
const COM_CODIGO = new Set(["entrada", "equipe", "perfil", "planejamento conferir", "skills", "cronograma", "projeto", "planilha", "reversa cobertura", "reversa grade", "reversa mapa", ...Object.keys(COMANDOS_LOOP).map((c) => `loop ${c}`), ...Object.keys(COMANDOS_GRAVAR).map((c) => `gravar ${c}`)]);

/** Todos os comandos: o nome → o que ele faz com os posicionais e as opções. */
const COMANDOS = {
  instalar: (_, o) => instalar(o),
  atualizar: (_, o) => atualizar(o),
  desinstalar: (_, o) => desinstalar(o),
  ...COMANDOS_TOOLKITS,
  ...COMANDOS_EQUIPES,
  ...COMANDOS_REPOS,
  ...COMANDOS_PLANEJAMENTO,
  ...COMANDOS_PAGINAS,
  ...COMANDOS_REVERSA,
  ...COMANDOS_FLUXOS,
  ...Object.fromEntries(Object.entries(COMANDOS_LOOP).map(([c, fn]) => [`loop ${c}`, ([id], o) => {
    const r = fn(id, o, { exec: ctx.exec, agora: agora() });
    ctx.log(r.texto);
    return r.codigo;
  }])),
  ...Object.fromEntries(Object.entries(COMANDOS_REQUISITOS).map(([c, fn]) => [`requisitos ${c}`, (p, o) => {
    const r = fn(p, o, { hoje: hoje(), exec: ctx.exec });
    if (o.json) return void ctx.log(JSON.stringify(r, null, 2));
    if (c === "corpo" && r.sem_numero.length) ctx.tela.aviso(`${r.sem_numero.join(", ")} ainda sem número no ELM: vai como texto`);
    ctx.log(r.texto);
  }])),
  ...Object.fromEntries(Object.entries(COMANDOS_GRAVAR).map(([c, fn]) => [`gravar ${c}`, (p, o) => { const r = fn(p, o, { exec: ctx.exec }); ctx.log(r.texto); return r.codigo; }])),
};

/** O comando pedido, com os apelidos resolvidos: → { cmd, grupo, sub }, sem o grupo e o sub no comando de um nome só. */
function comandoPedido(primeiro, resto, { json }) {
  const grupo = APELIDOS[primeiro] === "toolkits" ? "toolkits" : Object.hasOwn(GRUPOS, primeiro) ? primeiro : null;
  if (!grupo) return { cmd: primeiro, grupo: null, sub: null };
  const sub = resto.shift();
  // `sabia toolkits` sozinho, no terminal e sem --json: o menu; em pipe, ou com listar/ls, a lista
  const semSub = grupo === "toolkits" && ctx.interativo && !json ? "menu" : GRUPOS[grupo];
  return { cmd: `${grupo} ${APELIDOS[sub] ?? sub ?? semSub}`, grupo, sub };
}

/** O comando da pessoa, sem o -y, para a dica de quando falta o terminal. */
const linhaDigitada = (argv) => ["sabia", ...argv.filter((a) => a !== "-y" && a !== "--sim").map((a) => ((process.platform === "win32" ? /^[\w@%+=:,./~#\\-]+$/ : /^[\w@%+=:,./~#-]+$/).test(a) ? a : `'${a.replace(/'/g, "'\\''")}'`))].join(" ");

export async function main(argv = process.argv.slice(2)) {
  let args;
  try { args = lerArgs(argv); } catch (e) { console.error(`sabia: ${e.message}`); return 1; }
  const { posicionais: [primeiro, ...resto], opcoes } = args;
  if (opcoes.version) { ctx.log(VERSAO); return 0; }
  if (!primeiro) { ctx.log((process.stdout.isTTY ? BANNER + "\n\n" : "") + AJUDA); return 0; }
  const { cmd, grupo, sub } = comandoPedido(primeiro, resto, opcoes);
  if (!COMANDOS[cmd]) { console.error(`sabia: comando desconhecido "${grupo ? `${grupo} ${sub}` : cmd}" — veja sabia -h`); return 1; }
  if (opcoes.ajuda) {
    // a do grupo inteiro, quando a pessoa não disse qual dos comandos dele
    const doGrupo = grupo && grupo !== "planejamento" && (!sub || / (?:listar|menu)$/.test(cmd));
    ctx.log(ajudaDe(`sabia ${doGrupo ? grupo : cmd}`));
    return 0;
  }
  try {
    const fora = !SEM_TRAVA.has(cmd) && foraDaVersao(raizDe(opcoes));
    if (fora) throw new Error(fora);
    const codigo = await COMANDOS[cmd](resto, { ...opcoes, linha: linhaDigitada(argv) });
    return COM_CODIGO.has(cmd) ? codigo ?? 0 : 0;
  } catch (e) {
    if (e instanceof Cancelado) { ctx.tela.cancelar("cancelado — nada foi alterado"); return 0; }
    if (quadro.aberto) ctx.tela.cancelar("falhou");
    console.error(`sabia: ${e.message}`);
    return 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
