// A linha de comando em posicionais e opções.

const CURTAS = { "-y": "--sim", "-h": "--ajuda", "-v": "--version", "-a": "--alvo", "-t": "--toolkits" };

const BOOLEANAS = ["sim", "forcar", "semMcp", "mapa", "ajuda", "version", "json", "gravar", "semCommit", "rede", "md", "cfd", "todas", "retomar", "parecidas", "juntar", "validar", "propor", "refazer", "novaBase", "abrir", "trocar", "rebase", "publicar", "semPublicar", "ficar", "soTexto", "semConferir", "mesclado", "implementado", "aceitar"];

const COM_VALOR = ["alvo", "toolkits", "fonte", "indice", "fluxo", "projeto", "framework", "config", "porta", "sprint", "equipe", "id", "sigla", "nome", "base", "integracao", "usuario", "equipes", "ativa", "autonomia",
  "passo", "tarefa", "subagente", "saida", "fecho", "inicio", "desde", "efeito", "release", "unit", "confronto", "por", "molde", "conflito", "funcionalidade", "item", "arquivo", "visto", "titulo", "elm", "tirar", "juntado", "motivo"];

// a repetível guarda também a lista, em `<nome>s` (`requisitos novo --fonte a --fonte b`); a opção fica com o último valor, como as outras
const REPETIVEIS = ["fonte"];

export function lerArgs(argv) {
  const posicionais = [];
  const opcoes = {};
  for (let i = 0; i < argv.length; i++) {
    const a = CURTAS[argv[i]] ?? argv[i];
    if (!a.startsWith("-") || a === "-") { posicionais.push(a); continue; }
    const chave = a === "--help" ? "ajuda" : a.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase());
    // a desconhecida não vira posicional nem engole o nome seguinte (`--froce java`)
    if (!a.startsWith("--") || ![...BOOLEANAS, ...COM_VALOR].includes(chave))
      throw new Error(`opção desconhecida ${argv[i]} — veja: sabia ${posicionais[0] ? posicionais[0] + " " : ""}-h`);
    if (BOOLEANAS.includes(chave)) opcoes[chave] = true;
    else if (argv[i + 1] === undefined || argv[i + 1].startsWith("-")) throw new Error(`--${a.slice(2)} precisa de um valor`);
    else {
      opcoes[chave] = argv[++i];
      if (REPETIVEIS.includes(chave)) (opcoes[`${chave}s`] ??= []).push(argv[i]);
    }
  }
  return { posicionais, opcoes };
}
