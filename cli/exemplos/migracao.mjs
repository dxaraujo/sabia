// O sexto exemplo: a migração de um sistema de biblioteca em COBOL, a partir de uma extração do Reversa inventada, no meio do
// caminho. O `sabia projeto` grava os arquivos como numa equipe de verdade; aqui só se entregam itens e se escrevem as provas.
// Alguns desencontros ficam de propósito, para a tela Migração mostrar o que acertar. Fora do pacote, como o `exemplos.mjs`.
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PLANEJAMENTO as PLAN } from "../projeto/equipes.mjs";
import { escreverFeature } from "../projeto/cenarios.mjs";
import { fichaDaPasta, serializar } from "../projeto/ficha.mjs";
import { projetoDoRascunho } from "../acoes/projeto-do-rascunho.mjs";
import { COMANDOS_REQUISITOS } from "../requisitos/requisitos.mjs";
import { refazerMapa } from "../migracao/sincronia.mjs";
import { historicoDoBacklog } from "./historico.mjs";
import { semSegundoPlano } from "./texto.mjs";
import { tabela } from "../projeto/tabela.mjs";
import { somarDias } from "../projeto/datas.mjs";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "sabia.mjs"), VERSAO = JSON.parse(fs.readFileSync(path.join(path.dirname(CLI), "package.json"), "utf8")).version;
const util = (d) => { let x = d; while ([0, 6].includes(new Date(x).getUTCDay())) x = somarDias(x, -1); return x; };
const grade = (cab, ls) => [`| ${cab.join(" | ")} |`, `|${cab.map(() => "---").join("|")}|`, ...ls.map((l) => `| ${l.join(" | ")} |`)].join("\n");
const SDD = "legado/_reversa_sdd";
// unit: [prefixo, título, programa, regras]
const UNITS = {
  emprestimo: ["EMP", "Empréstimo", "EMPREST.cbl", ["O leitor leva até três livros por vez", "O prazo do empréstimo é de quatorze dias", "O leitor com multa em aberto não leva livro", "O livro de consulta não sai da biblioteca", "O professor leva até cinco livros por vez", "O prazo que termina em dia fechado passa ao próximo dia aberto", "O empréstimo registra o atendente que o fez", "O leitor com cadastro vencido não leva livro", "O livro reservado só sai para quem reservou", "O comprovante traz a data de devolução"]],
  renovacao: ["REN", "Renovação", "RENOVA.cbl", ["O empréstimo se renova até duas vezes", "A renovação conta quatorze dias da data em que foi pedida", "O livro reservado por outro leitor não se renova", "O empréstimo atrasado não se renova", "A renovação por telefone pede o número do cadastro", "O professor renova até quatro vezes"]],
  multa: ["MUL", "Multa", "MULTA.cbl", ["A multa é de um real por dia de atraso", "O domingo não conta no atraso", "O feriado municipal não conta no atraso", "A multa para de crescer em trinta reais", "O livro perdido cobra o valor do acervo", "O chefe do setor pode perdoar a multa", "O perdão da multa guarda o motivo", "A multa paga libera o leitor na hora"]],
  reserva: ["RES", "Reserva", "RESERVA.cbl", ["O leitor reserva até dois livros emprestados", "A reserva vale três dias depois da devolução", "A fila da reserva segue a ordem do pedido", "O leitor é avisado quando o livro volta", "A reserva vencida passa ao próximo da fila", "O leitor com multa não reserva"]],
  relatorio: ["REL", "Relatórios", "RELAT.cbl", ["O resumo do dia lista empréstimos e devoluções", "O relatório de atrasados sai em papel toda segunda", "O inventário anual lista os livros sem movimento", "A etiqueta de lombada sai na impressora matricial"]],
};
const ids = (p, a, b) => (b ? `${p}-${String(a).padStart(2, "0")}..${String(b).padStart(2, "0")}` : `${p}-${String(a).padStart(2, "0")}`);
const requisitos = ([p, titulo, prog, rs], troca = {}) => `# ${titulo}\n\n## Regras de Negócio\n\n${grade(["ID", "Regra", "Evidência", "Conf."], rs.map((t, k) => [ids(p, k + 1), troca[k + 1] ?? t, `\`${prog}:${120 + 37 * k}\``, "🟢"]))}\n`;
const ITENS = [["E1", "épico", "Empréstimo no balcão", "", "", "Empréstimo", "", ""], ["F1", "fatia", "Conferir quem pode levar livro", "M", "E1", "", "", "EMP-01, EMP-03, EMP-05, EMP-08"], ["F2", "fatia", "Calcular o prazo de devolução", "M", "E1", "", "F1", "EMP-02, EMP-06"], ["F3", "fatia", "Registrar o empréstimo e o comprovante", "M", "E1", "", "F2", "EMP-04, EMP-07, EMP-10"],
  ["E2", "épico", "Atraso e multa", "", "", "Empréstimo", "", ""], ["F4", "fatia", "Calcular a multa do atraso", "G", "E2", "", "F2", "MUL-01..05"], ["F5", "fatia", "Perdoar e receber a multa", "M", "E2", "", "F4", "MUL-06..08"],
  ["E3", "épico", "Renovação", "", "", "Renovação", "", ""], ["F6", "fatia", "Renovar no balcão", "M", "E3", "", "F3", "REN-01..04, REN-06"], ["F7", "fatia", "Renovar por telefone", "P", "E3", "", "F6", "REN-05"],
  ["E4", "épico", "Reserva", "", "", "Reserva", "", ""], ["F8", "fatia", "Reservar e avisar o leitor", "M", "E4", "", "F3", "RES-01, RES-04, RES-06, EMP-09"], ["F9", "fatia", "Andar a fila da reserva", "M", "E4", "", "F8", "RES-02, RES-03, RES-05"],
  ["E5", "épico", "Desligar o sistema antigo", "", "", "Virada", "", ""], ["F10", "fatia", "Resumo do dia", "P", "E5", "", "F5", "REL-01"], ["F11", "fatia", "Virar a chave e desligar o antigo", "P", "E5", "", "F7, F9, F10", ""]];
const RASCUNHO = `# Projeto

**Extração:** ${SDD}
**Confronto:** .sabia/local/confronto.md
**Quando discordam:** vale o legado, menos no que o regulamento de 2026 mudou
**Virada:** F11

## Releases

${grade(["Release", "Dentro de", "Objetivos"], [["Empréstimo", "", "o balcão empresta e cobra sem o sistema antigo"], ["Renovação", "", "o leitor renova sem ir ao balcão"], ["Reserva", "", "o leitor entra na fila do livro"], ["Virada", "", "o sistema antigo é desligado"]])}

## Itens

${grade(["Ref", "Tipo", "Título", "Tam.", "Pai", "Release", "Depende de", "Fonte"], ITENS)}

## Perguntas

${grade(["Pergunta", "Dono", "Segura", "Fonte", "Até"], [["O teto da multa continua em trinta reais?", "bia.lima", "F4", "Q-01", ""], ["O leitor é avisado por e-mail ou por mensagem?", "rui.prado", "F8", "Q-02", ""], ["O perdão da multa pede aprovação do chefe?", "rui.prado", "F5", "Q-03", ""]])}

## Já existe

${grade(["Já existe", "Onde"], [["REL-03", "`InventarioService.java:41`"]])}

## Não vai

${grade(["Não vai", "Motivo"], [["REL-02", "o relatório em papel acabou; a consulta na tela o substitui"], ["REL-04", "as etiquetas agora vêm prontas do fornecedor"]])}
`;
const MOLDE = `# Molde da migração

**Agrupar por:** processo no destino

## Grupos

${grade(["Grupo", "Depende de", "Leva"], [["Empréstimo", "", "tudo"], ["Renovação", "Empréstimo", "só o que muda"], ["Reserva", "Empréstimo", "tudo"], ["Relatórios", "Empréstimo", "tudo"]])}

## Categorias

${grade(["Categoria", "Depende de", "O que entra"], [["Quem pode", "", "condições do leitor e do livro"], ["Cálculo", "Quem pode", "prazos, limites e valores"], ["Registro", "Cálculo", "o que fica gravado e o que se imprime"]])}

## Onde cada parte entra

${grade(["Parte da extração", "Grupo", "Categoria"], [["emprestimo", "Empréstimo", "Quem pode"], ["EMP-02, EMP-06", "Empréstimo", "Cálculo"], ["EMP-07, EMP-10", "Empréstimo", "Registro"], ["multa", "Empréstimo", "Cálculo"], ["MUL-06..08", "Empréstimo", "Registro"], ["renovacao", "Renovação", "Quem pode"], ["REN-01, REN-02, REN-06", "Renovação", "Cálculo"], ["reserva", "Reserva", "Quem pode"], ["RES-02, RES-03, RES-05", "Reserva", "Cálculo"], ["RES-04", "Reserva", "Registro"], ["relatorio", "Relatórios", "Registro"]])}

## Casas vazias

${grade(["Casa vazia", "Resposta"], [["Renovação · Registro", "é o mesmo do empréstimo"], ["Relatórios · Quem pode", "todo atendente consulta"], ["Relatórios · Cálculo", "os relatórios só listam"]])}
`;
const CONFRONTO = grade(["Regra", "Estado", "Onde"], [["EMP-01", "tem parte", "`LimiteService.java:18`"], ["EMP-02", "faz diferente", "`PrazoService.java:9`"], ["EMP-03", "não achada", "busquei multa e bloqueio"], ["EMP-07", "tem parte", "`EmprestimoController.java:52`"], ["MUL-01", "não achada", "busquei multa"], ["RES-01", "não achada", "busquei reserva"], ["REL-01", "tem parte", "`ResumoService.java:12`"], ["REL-03", "já existe", "`InventarioService.java:41`"]]);
// as entregas: [item, dias antes de hoje, provas: [regras, onde, prova, resultado]]
const ENTREGAS = [["F1", 58, [["EMP-01, EMP-05", "`LimiteService.podeLevar`", "CT-001, comparado com o legado", "igual"], ["EMP-03, EMP-08", "`LeitorService.situacao`", "CT-002", "igual"]]],
  ["F2", 47, [["EMP-02", "`PrazoService.calcular`", "CT-001, comparado com o legado", "igual"], ["EMP-06", "`PrazoService.proximoDiaAberto`", "CT-002", "diferença aceita: o calendário novo já traz os feriados (bia.lima)"]]],
  ["F3", 33, [["EMP-04, EMP-07", "`EmprestimoService.registrar`", "CT-001", "igual"], ["EMP-10", "`ComprovanteService.gerar`", "CT-003", "igual"]]],
  ["F4", 19, [["MUL-01..03", "`MultaService.calcular`", "CT-001, comparado com o legado", "igual"], ["MUL-04", "`MultaService.teto`", "CT-002", "a multa passou de trinta reais no atraso de 40 dias"]]],
  ["F6", 6, []]];

/** Os requisitos nas quatro situações: implementados por uma ou mais fatias, com a fatia em andamento, aprovados à espera
 *  de fatia e um ainda a aprovar. */
function requisitosDoExemplo(raiz, hoje, id, ler, por) {
  const quem = { hoje, exec: spawnSync }, faz = (c, p, x = {}) => COMANDOS_REQUISITOS[c](p, { projeto: raiz, semConferir: true, ...x }, quem);
  const escreve = (arq, titulo, rs) => { const fm = /^---\n[^]*?\n---\n/.exec(ler(arq))[0]; por(arq, `${fm}# ${titulo}\n\n${rs.map((t) => `- ${t}.`).join("\n")}\n`); };
  const novo = (sigla, titulo, funcionalidade, rs, x = {}) => { const r = faz("novo", [sigla, titulo], { funcionalidade, ...x }); escreve(r.caminho, titulo, rs); return r; };
  const codigo = (reqs, classe) => { const src = `src/main/java/biblioteca/${classe}.java`; por(src, `package biblioteca;\n\npublic class ${classe} {\n}\n`); for (const r of reqs) faz("ligar", [r, src]); };
  for (const [ref, funcionalidade, classe, ...reqs] of [["F1", "emprestimo", "LimiteService", ["REG", "Quem pode levar livro", ["O leitor leva até três livros por vez", "O professor leva até cinco", "Com multa em aberto, não leva"]], ["MSG", "Limite atingido", ["Você já está com o limite de livros"]]],
    ["F2", "emprestimo", "PrazoService", ["REG", "Prazo de devolução", ["São quatorze dias", "O dia fechado passa ao próximo aberto"]]], ["F4", "multa", "MultaService", ["REG", "Cálculo da multa", ["Um real por dia de atraso", "Domingo e feriado não contam", "Para em trinta reais"]]]]) {
    const rs = reqs.map(([s, t, rs_]) => novo(s, t, funcionalidade, rs_, { item: id(ref) }).id); faz("aprovar", [id(ref)]); codigo(rs, classe); faz("levar", [id(ref)]);
  }
  // a mesma regra, mudada depois por outra fatia
  const c = faz("abrir", ["REG-emprestimo-01"], { item: id("F6") }); escreve(c.caminho, "Quem pode levar livro", ["O leitor leva até três livros por vez", "O professor leva até cinco", "Com multa em aberto, não leva nem renova"]); faz("aprovar", [id("F6")]); faz("levar", [id("F6")]);
  // os que esperam uma fatia, e o que ainda falta aprovar
  const prontos = [novo("REG", "Perdão da multa", "multa", ["Só o chefe do setor perdoa", "O motivo fica gravado"]), novo("REG", "Fila de reserva", "reserva", ["A fila é por ordem de chegada"]), novo("HF", "Reservar um livro emprestado", "reserva", ["O leitor pede a reserva no balcão ou por telefone"])]; faz("aprovar", prontos.map((r) => r.id));
  novo("MSG", "Livro disponível", "reserva", ["O livro que você reservou está no balcão até {data}"]);
  faz("abrir", ["REG-multa-01"], { item: id("F5") }); faz("abrir", ["REG-multa-02"], { item: id("F5") });
}

export function gerarMigracao(raiz, remoto, { hoje }) {
  const rodar = (...a) => execFileSync("git", ["-C", raiz, ...a], { stdio: ["ignore", "pipe", "pipe"] }), por = (f, t) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), typeof t === "string" ? t : `${JSON.stringify(t, null, 2)}\n`); };
  const ler = (f) => fs.readFileSync(path.join(raiz, f), "utf8"), inicio = somarDias(hoje, -((new Date(hoje).getUTCDay() + 6) % 7) - 70), ana = { usuario: "ana.souza", nome: "Ana Souza", produto: true };
  fs.mkdirSync(raiz, { recursive: true }); rodar("init", "-q", "-b", "main"); semSegundoPlano(rodar);
  const r0 = spawnSync(process.execPath, [CLI, "instalar", "-a", "opencode", "-y", "--fonte", path.join(path.dirname(CLI), ".."), "--projeto", raiz], { cwd: raiz, encoding: "utf8" }); if (r0.status !== 0) throw new Error(r0.stderr || r0.stdout);
  for (const [u, x] of Object.entries(UNITS)) por(`${SDD}/${u}/requirements.md`, requisitos(x));
  por(`${SDD}/questions.md`, `# Perguntas\n\n${[["Q-01", "Teto da multa", "o teto da multa continua em trinta reais?"], ["Q-02", "Aviso da reserva", "o leitor é avisado por e-mail ou por mensagem?"], ["Q-03", "Perdão", "o perdão da multa pede aprovação do chefe?"]].map(([id, t, q]) => `### ${id} · ${t}\n\n**Pergunta:** ${q}\n\n**Resposta:** <!-- -->\n`).join("\n")}`);
  por(".gitignore", ".sabia/local/\n");
  por(".sabia/config/agentes.json", { alvos: ["opencode"], sabia: VERSAO, formato_spec: "openspec", validar_spec: false, equipes: [{ sigla: "bib", nome: "Biblioteca Municipal", planejamento: PLAN, branch_base: "main" }] });
  por(".sabia/local/perfil.json", { usuario: "ana.souza", equipes: ["bib"], ativa: "bib", autonomia: "IA supervisionada" });
  por(".sabia/sabia.md", "# Sabiá\n\n## Resumo\n\nMigração do sistema da biblioteca, de COBOL para Java, a partir da extração do Reversa. Projeto de exemplo, com dados inventados.\n\n## Comandos\n\n| Ação | biblioteca |\n|---|---|\n| Testes | `mvn test` |\n");
  por(`${PLAN}/acordos.json`, { modo: "kanban", escopo: "fechado", meta: "desligar o sistema antigo da biblioteca", prazo: somarDias(inicio, 7 * 24 - 3), vazao_inicial: 1, limite_wip: 2, sle: { dias: 10, percentual: 85 } });
  por(`${PLAN}/equipe.json`, { membros: [["Ana Souza", 0, 0, 1], ["Bia Lima", 0, 1, 0], ["Caio Reis", 1, 0, 0], ["Davi Melo", 1, 0, 0]].map(([nome, d, e, p]) => ({ nome, usuario: nome.toLowerCase().replace(" ", "."), desenvolvedor: Boolean(d), especificador: Boolean(e), produto: Boolean(p), horas_semana: 40, ativo: true, ausencias: [] })) });
  por(".sabia/local/projeto.md", RASCUNHO); por(".sabia/local/molde-migracao.md", MOLDE); por(".sabia/local/confronto.md", `# Confronto\n\n${CONFRONTO}\n`);
  const r = projetoDoRascunho({ projeto: raiz, agora: new Date(`${inicio}T12:00:00Z`), arquivo: ".sabia/local/projeto.md", inicio, usuario: ana, gravar: true });
  if (!r.gravou) throw new Error(`migracao: ${r.erros.join("; ")}`);
  const id = (ref) => r.ids[ref], muda = (ref, campos) => { const ls = ler(`${PLAN}/backlog.md`).split("\n"), cab = ls.find((l) => /^\| id \|/.test(l)).split("|").map((c) => c.trim()); por(`${PLAN}/backlog.md`, ls.map((l) => { if (!l.startsWith(`| ${id(ref)} |`)) return l; const c = l.split("|"); for (const [k, v] of Object.entries(campos)) c[cab.indexOf(k)] = ` ${v} `; return c.join("|"); }).join("\n")); };
  const devs = ["caio.reis", "davi.melo"], trabalho = [];
  ENTREGAS.forEach(([ref, dias, provas], k) => {
    const fim = util(somarDias(hoje, -dias)); muda(ref, { status: "concluida", "responsável": devs[k % 2], concluida_em: fim }); trabalho.push([id(ref), "desenvolvimento", devs[k % 2], "", util(somarDias(fim, -8)), fim]);
    // os cenários da ficha, que as provas citam
    const cts = [...new Set(provas.flatMap((p) => p[2].match(/CT-\d+/g) ?? []))].sort(); if (cts.length) {
      const pasta = `${PLAN}/fatias/${fs.readdirSync(path.join(raiz, PLAN, "fatias")).find((x) => x.startsWith(`${id(ref)}-`))}`, f = fichaDaPasta(pasta), nome = `${pasta.split("/").at(-1)}.feature`, ficha = JSON.parse(ler(f));
      por(`${pasta}/${nome}`, escreverFeature({ id: ficha.id, titulo: ficha.titulo, cenarios: cts.map((c) => ({ numero: Number(c.slice(3)), titulo: `${provas.filter((p) => p[2].includes(c)).map((p) => p[0]).join(", ")}: o mesmo resultado do sistema antigo`,
        passos: [{ palavra: "Dado", texto: "os dados de exemplo do legado" }, { palavra: "Quando", texto: "a mesma entrada é usada no sistema novo" }, { palavra: "Então", texto: "o resultado é o do legado" }] })) }));
      por(f, serializar("ficha", { ...ficha, cenarios: nome }));
    }
    if (provas.length) por(`${PLAN}/provas/${id(ref)}.md`, `# Provas — ${id(ref)}\n\n${grade(["Regra", "Onde", "Prova", "Resultado", "Em"], provas.map((p) => [...p, util(somarDias(fim, -1))]))}\n`);
  });
  muda("F5", { status: "em-andamento", "responsável": devs[0] }); trabalho.push([id("F5"), "desenvolvimento", devs[0], "", util(somarDias(hoje, -3)), ""]);
  for (const e of ["E1", "E2", "E3", "E4", "E5"]) muda(e, { status: "fatiado" });
  por(`${PLAN}/kanban.md`, `# Kanban\n\n## Itens\n\n${grade(["Item", "Trabalho", "Responsável", "Tarefas", "iniciada_em", "concluida_em"], trabalho)}\n`);
  // a resposta de uma pergunta e a descoberta de uma entrega, como a skill as grava
  por(`${PLAN}/cobertura.md`, `${ler(`${PLAN}/cobertura.md`).replace(/^(\| O teto da multa .*\|)[^|]*(\|[^|]*\|)$/m, "$1 continua, pelo regulamento de 2026 $2").trimEnd()}\n\n## Descobertas\n\n${grade(["Descoberta", "O que diz", "Onde", "Item"], [["DES-01", "o leitor com mais de 65 anos tem uma semana a mais de prazo", "`EMPREST.cbl:612`", id("F2")]])}\n`);
  refazerMapa(raiz, PLAN, { hoje });
  requisitosDoExemplo(raiz, hoje, id, ler, por);
  // o Reversa atualizou a extração depois do plano
  por(`${SDD}/reserva/requirements.md`, requisitos(UNITS.reserva, { 2: "A reserva vale cinco dias depois da devolução" }));
  por("README.md", `# Biblioteca Municipal\n\nProjeto de exemplo do Sabiá: a **migração de um sistema em COBOL** a partir de uma extração do Reversa, em Kanban de escopo fechado, no meio do caminho. Os dados são inventados. Gerado pelo \`cli/exemplos.mjs\`.\n\n- O painel, na aba Migração: \`npx sabia painel\`\n- O que não combina entre os arquivos: \`npx sabia reversa sincronia\`\n- O que falta provar antes de desligar o antigo: \`npx sabia reversa batimento\`\n`);
  fs.mkdirSync(path.dirname(remoto), { recursive: true }); execFileSync("git", ["init", "-q", "--bare", "-b", "main", remoto]); semSegundoPlano((...a) => execFileSync("git", ["-C", remoto, ...a]));
  // cada item fica pronto dez dias antes de começar; o que ainda não começou, desde a semana passada
  historicoDoBacklog(raiz, `${PLAN}/backlog.md`, tabela(ler(`${PLAN}/backlog.md`), "id").filter((l) => ["fatia", "bug"].includes(l.tipo)).map((l) => { const t = trabalho.find((x) => x[0] === l.id); return { id: l.id, titulo: l["título"], tipo: l.tipo, entrou: inicio, pronto: t ? somarDias(t[4], -10) : l.status === "elegivel" ? somarDias(hoje, -7) : null, ini: t?.[4], fim: t?.[5] || null }; }), { inicio, hoje });
  rodar("remote", "add", "origin", remoto); rodar("add", "-A"); rodar("commit", "-q", "-m", "Biblioteca Municipal: projeto de exemplo do Sabiá (migração)"); rodar("push", "-q", "-u", "origin", "main"); rodar("remote", "set-head", "origin", "main");
  return raiz;
}
