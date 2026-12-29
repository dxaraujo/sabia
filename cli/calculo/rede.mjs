// A rede de precedência: quem precisa terminar antes de quem, entre os itens e entre as releases.
import { CANCELADO, CONTA, lerDepende, statusColuna, TERMINAL } from "../projeto/backlog.mjs";
import { mesmoId } from "../projeto/equipes.mjs";
import { semValor } from "../projeto/tabela.mjs";
import { minusculas } from "../projeto/texto.mjs";


/** As linhas do backlog.md como as precedências as leem. */
export const itensDaRede = (linhas) => linhas.map((l) => ({ id: l.id, titulo: l["título"] || null, tipo: l.tipo || null, status: statusColuna(l.status), concluida_em: l.concluida_em || null, tamanho: semValor(l.tamanho) ? null : l.tamanho, pai: semValor(l.pai) ? null : l.pai, depende: lerDepende(l["depende de"]) }));

/** A rede das precedências. Depender de um épico é depender de todas as fatias dele, e a precedência do épico vale para as
 *  fatias dele. → { deps: Map(id → [ids de fatia e bug]), espera: Map(id → [ids ainda abertos, como foram escritos]),
 *  erros: [{ id, texto }], avisos: [texto] }. São erro: o id que não existe, a sustentação, o item que depende dele mesmo e
 *  o ciclo. */
export function redeDe(itens) {
  const por = new Map(itens.map((x) => [minusculas(x.id), x])), filhos = new Map(), erros = [], avisos = [], deps = new Map(), espera = new Map();
  for (const x of itens) if (x.pai && CONTA.has(x.tipo)) filhos.set(minusculas(x.pai), [...(filhos.get(minusculas(x.pai)) ?? []), x]);
  const vivas = (e) => (filhos.get(minusculas(e.id)) ?? []).filter((x) => !CANCELADO.has(x.status)), diretas = new Map();
  for (const x of itens) {
    const ds = [];
    for (const id of x.depende ?? []) {
      const d = por.get(minusculas(id));
      if (!d) erros.push({ id: x.id, texto: `${x.id} depende de ${id}, que não está no backlog` });
      else if (d === x) erros.push({ id: x.id, texto: `${x.id} depende dele mesmo` });
      else if ([x, d].some((y) => !CONTA.has(y.tipo) && y.tipo !== "épico")) erros.push({ id: x.id, texto: `${x.id} depende de ${d.id}: só fatia, bug e épico têm precedência` });
      else if ((x.pai && mesmoId(x.pai, d.id)) || (d.pai && mesmoId(d.pai, x.id))) erros.push({ id: x.id, texto: `${x.id} depende de ${d.id}: um épico e a fatia dele não esperam um pelo outro` });
      else {
        if (!TERMINAL.has(x.status) && CANCELADO.has(d.status)) avisos.push(`${x.id} depende de ${d.id}, que foi cancelado: tire a precedência ou troque`);
        if (!TERMINAL.has(x.status) && d.tipo === "épico" && !TERMINAL.has(d.status) && !vivas(d).length) avisos.push(`${x.id} depende do épico ${d.id}, que ainda não tem fatias: ele fica fora da conta`);
        if (!ds.includes(d)) ds.push(d);
      }
    }
    diretas.set(minusculas(x.id), ds);
  }
  for (const x of itens) {
    const pai = x.pai && CONTA.has(x.tipo) ? por.get(minusculas(x.pai)) : null, todas = [...new Set([...(diretas.get(minusculas(x.id)) ?? []), ...(pai ? diretas.get(minusculas(pai.id)) ?? [] : [])])];
    espera.set(x.id, TERMINAL.has(x.status) ? [] : todas.filter((d) => !TERMINAL.has(d.status) && d !== x).map((d) => d.id));
    if (CONTA.has(x.tipo) && !CANCELADO.has(x.status)) deps.set(x.id, [...new Set(todas.flatMap((d) => (d.tipo === "épico" ? vivas(d) : CANCELADO.has(d.status) ? [] : [d])))].filter((d) => d !== x).map((d) => d.id));
  }
  // o ciclo: o caminho que volta ao começo, dito uma vez
  const cor = new Map(), pilha = [];
  const visita = (id) => {
    cor.set(id, 1); pilha.push(id);
    for (const d of deps.get(id) ?? []) {
      if (cor.get(d) === 1) { const c = pilha.slice(pilha.indexOf(d)); erros.push({ id: c[0], ciclo: c, texto: `ciclo: ${[...c, c[0]].join(" espera ")}` }); }
      else if (!cor.has(d)) visita(d);
    }
    pilha.pop(); cor.set(id, 2);
  };
  for (const id of deps.keys()) if (!cor.has(id)) visita(id);
  return { deps, espera, erros, avisos };
}

/** O caminho crítico do que falta: a sequência mais longa de itens que esperam um pelo outro, em dias úteis. O concluído
 *  vale 0; o em andamento, a duração inteira. `dias(item)`, a duração. → { total, caminho: [ids], itens: Map(id → { dias,
 *  folga, critico, segura }) } ou nulo com ciclo. `segura`, quantos itens abertos vêm depois. Sem precedência entre itens
 *  abertos não há caminho. */
export function caminhoCritico(itens, rede, dias) {
  if (rede.erros.some((e) => e.ciclo)) return null;
  const por = new Map(itens.filter((x) => rede.deps.has(x.id) && !TERMINAL.has(x.status)).map((x) => [x.id, x])), dep = (id) => rede.deps.get(id).filter((d) => por.has(d)), depois = new Map([...por.keys()].map((id) => [id, []]));
  for (const id of por.keys()) for (const d of dep(id)) depois.get(d).push(id);
  const dur = new Map([...por].map(([id, x]) => [id, dias(x)])), cedo = new Map(), tarde = new Map();
  const EF = (id) => { if (!cedo.has(id)) cedo.set(id, dur.get(id) + Math.max(0, ...dep(id).map(EF))); return cedo.get(id); };
  const total = Math.max(0, ...[...por.keys()].map(EF));
  const LF = (id) => { if (!tarde.has(id)) tarde.set(id, Math.min(total, ...depois.get(id).map((s) => LF(s) - dur.get(s)))); return tarde.get(id); };
  const tem = [...depois.values()].some((v) => v.length), alcanca = (id, v = new Set()) => { for (const s of depois.get(id)) if (!v.has(s)) { v.add(s); alcanca(s, v); } return v; };
  const caminho = [];
  if (tem) for (let id = [...por.keys()].find((x) => EF(x) === total && dep(x).length) ?? [...por.keys()].find((x) => EF(x) === total); id; id = dep(id).find((d) => EF(d) === EF(id) - dur.get(id))) caminho.unshift(id);
  return { total, caminho, itens: new Map([...por.keys()].map((id) => [id, { dias: dur.get(id), folga: LF(id) - EF(id), critico: tem && LF(id) === EF(id), segura: alcanca(id).size }])), depois };
}

/** Os nomes das releases que uma release espera, por qualquer caminho, pelo campo `Depende de`: o da release vale para as
 *  sub-releases dela, e esperar uma release é esperar também as subs. `releases`: [{ release, dentro_de, depende }]. */
function esperasDasReleases(releases) {
  const nomes = new Map(releases.map((r) => [minusculas(r.release), r])), feitas = new Map();
  const de = (r) => {
    if (feitas.has(r.release)) return feitas.get(r.release);
    const out = new Set(), fila = [r]; feitas.set(r.release, out);
    for (let x; (x = fila.shift());) {
      const pai = x.dentro_de && nomes.get(minusculas(x.dentro_de));
      for (const n of [...(x.depende ?? []), ...(pai?.depende ?? [])]) {
        const d = nomes.get(minusculas(n));
        for (const y of d ? [d, ...releases.filter((s) => s.dentro_de && minusculas(s.dentro_de) === minusculas(d.release))] : []) if (!out.has(y.release)) { out.add(y.release); fila.push(y); }
      }
    }
    return out;
  };
  for (const r of releases) de(r);
  return feitas;
}

/** As setas entre releases, em qualquer escopo: as do campo `Depende de` do roadmap.md, a fonte da precedência entre elas:
 *  [{ de, para, itens: [[id, espera]] }], com os itens que explicam cada uma, sem as que outra sequência já diz. A
 *  precedência dos itens não cria seta: o que o arquivo não diz, ou diz ao contrário, vira aviso. */
export function setasDe(itens, rede, releases = []) {
  const nomes = new Map(releases.map((r) => [minusculas(r.release), r.release])), item = new Map(itens.map((x) => [x.id, x])), pares = new Map(), avisos = [], es = [];
  for (const [id, ds] of rede.deps) for (const d of ds) {
    const a = item.get(d)?.release, b = item.get(id)?.release;
    if (!a || !b || a === b) continue;
    const c = JSON.stringify([a, b]); pares.set(c, [...(pares.get(c) ?? []), [d, id]]);
  }
  for (const r of releases) for (const n of r.depende ?? []) {
    const d = nomes.get(minusculas(n));
    if (!d) avisos.push(`${r.release}: Depende de ${n}, que não existe no roadmap.md`);
    else if (d !== r.release && !es.some(([a, b]) => a === d && b === r.release)) es.push([d, r.release]);
  }
  const espera = esperasDasReleases(releases), tem = (a, b) => espera.get(b)?.has(a) ?? false, vistos = new Set();
  for (const [a, b] of es) if (tem(b, a)) { const c = [a, b].sort().join(" e "); if (!vistos.has(c)) { vistos.add(c); avisos.push(`${c} esperam uma pela outra no roadmap.md`); } }
  // a precedência dos itens contra o arquivo: um aviso por release
  const falta = new Map();
  for (const [c, ps] of pares) {
    const [a, b] = JSON.parse(c), abertos = ps.filter(([, x]) => !TERMINAL.has(item.get(x).status));
    if (!abertos.length || !nomes.has(minusculas(a)) || !nomes.has(minusculas(b)) || tem(a, b)) continue;
    if (tem(b, a) || pares.has(JSON.stringify([b, a]))) avisos.push(`${b} tem item que espera a ${a}, contra a ordem das releases: ${abertos.slice(0, 4).map(([d, x]) => `${x} espera ${d}`).join("; ")}`);
    else falta.set(b, [...(falta.get(b) ?? []), [a, abertos[0]]]);
  }
  const pelosItens = falta.size ? dependeDasReleases(releases.map((r) => r.release), [...pares.keys()].map((c) => JSON.parse(c))) : null;
  for (const [b, fs_] of falta) {
    const diretas = fs_.filter(([a]) => pelosItens.get(b)?.includes(a)), quais = diretas.length ? diretas : fs_;
    avisos.push(`${b}: pelos itens, espera ${quais.map(([a]) => a).join(" e ")} (${quais.slice(0, 3).map(([, [d, x]]) => `${x} espera ${d}`).join("; ")}), e o roadmap.md não diz. Preencha o Depende de da release`);
  }
  // sai a seta que outra sequência já diz
  const setas = es.filter(([a, b]) => !es.some(([x, y]) => y === b && x !== a && tem(a, x) && !tem(x, a))).map(([de, para]) => ({ de, para, itens: pares.get(JSON.stringify([de, para])) ?? [] }));
  return { setas, avisos };
}

/** O `Depende de` de cada release nova, tirado das precedências dos itens: só as releases que vêm antes, e sem as que outra
 *  já diz. `ordem`: os nomes; `pares`: [[release esperada, release que espera]]. → Map(nome → [nomes]) */
export function dependeDasReleases(ordem, pares) {
  const pos = new Map(ordem.map((n, k) => [n, k])), out = new Map();
  for (const n of ordem) {
    const ds = [...new Set(pares.filter(([a, b]) => b === n && pos.has(a) && pos.get(a) < pos.get(n)).map(([a]) => a))];
    const alcanca = (de, alvo) => (out.get(de) ?? []).some((x) => x === alvo || alcanca(x, alvo));
    out.set(n, ds.filter((d) => !ds.some((x) => x !== d && alcanca(x, d))).sort((a, b) => pos.get(a) - pos.get(b)));
  }
  return out;
}
