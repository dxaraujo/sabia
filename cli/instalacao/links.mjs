// Os links dos arquivos copiados para o projeto: relativos ao lugar onde o arquivo ficou.
import fs from "node:fs";
import path from "node:path";

/**
 * O texto de um arquivo que muda de pasta (a cópia de um passo ou template em .sabia/fluxo/ e .sabia/template/): cada link
 * relativo continua apontando para o mesmo arquivo, agora a partir de `para`. Fica como está o link externo, a âncora
 * (#…), o caminho absoluto ou com ~, o exemplo com <…> e o que está em código (`…` e ```…```).
 */
export function realocarLinks(texto, de, para) {
  const mover = (trecho) => trecho.replace(/\]\(([^)\s#]+)(#[^)\s]*)?\)/g, (todo, alvo, anc = "") => {
    if (/^[a-z][a-z0-9+.-]*:|^[/~]|[<>]/i.test(alvo)) return todo;
    const novo = path.relative(para, path.resolve(de, alvo)).split(path.sep).join("/") || ".";
    return `](${novo}${anc})`;
  });
  // os trechos de código (cercas e crases) ficam intactos: são exemplos, não links do arquivo
  return texto.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((t, i) => (i % 2 ? t : mover(t))).join("");
}

/** A frase no topo do arquivo de references/ com link: o agente lê o link a partir dele, não da raiz da skill. */
export const AVISO_LINKS = "_Os links deste arquivo são relativos à pasta dele (como em Markdown), não à raiz da skill._";

/**
 * Os links (`](…)`) ficam relativos ao arquivo que os tem, como em Markdown: no SKILL.md, `references/…` e `../<skill>/…`
 * (o mesmo que relativo à raiz da skill, do padrão Agent Skills); num arquivo de references/, `../pontos.md`,
 * `../../../sa-x/SKILL.md`, com o AVISO_LINKS no topo. Caminho fora de link (o citado em código ou texto) fica relativo
 * à raiz da skill. Roda depois da conferência, que valida os links pela `base`.
 */
export function relativizar(staging, base) {
  const raizSkills = path.join(staging, "skills"), nomes = new Set(fs.readdirSync(raizSkills));
  const esc = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const reLink = new RegExp(`\\]\\(${esc}/([^/)\`#\\s]+)/([^)#\\s]*)`, "g");
  const reTexto = new RegExp(`(\`|\\s)${esc}/([^/)\`#\\s]+)/`, "g");
  for (const s of nomes) {
    const pilha = [path.join(raizSkills, s)];
    while (pilha.length) {
      const d = pilha.pop();
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const f = path.join(d, e.name);
        if (e.isDirectory()) { pilha.push(f); continue; }
        if (!f.endsWith(".md")) continue;
        const antes = fs.readFileSync(f, "utf8");
        let links = 0;
        let depois = antes.replace(reLink, (todo, dono, resto) => {
          if (!nomes.has(dono)) return todo;
          links++;
          const alvo = path.join(raizSkills, dono, resto);
          return `](${path.relative(path.dirname(f), alvo).split(path.sep).join("/") || "."}`;
        });
        depois = depois.replace(reTexto, (todo, pre, dono) => (nomes.has(dono) ? `${pre}${dono === s ? "" : `../${dono}/`}` : todo));
        if (links && path.dirname(f) !== path.join(raizSkills, s)) {
          // depois do resumo em itálico (a primeira linha do passo), se houver
          const m = depois.match(/^_[^\n]*_\n\n/);
          depois = m ? m[0] + AVISO_LINKS + "\n\n" + depois.slice(m[0].length) : AVISO_LINKS + "\n\n" + depois;
        }
        if (depois !== antes) fs.writeFileSync(f, depois);
      }
    }
  }
}
