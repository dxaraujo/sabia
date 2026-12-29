// Concluir o atendimento, com a resposta (`sa-atender.atender`, passo finalizar), ou a fatia e o bug com o MR já mesclado
// (`sa-desenvolver.encerrar`, passo concluir). Aqui só se registra a conclusão: o archive, a publicação e a worktree
// continuam na `sa-desenvolver.encerrar`.
import { comDesvioDaVirada, sabiaNaVirada, situacaoDaVirada } from "../migracao/mapa.mjs";
import { ehData } from "../projeto/datas.mjs";
import { partesDoId } from "../projeto/equipes.mjs";
import { ID_FONTE } from "../projeto/ids.mjs";
import { semValor, tabela } from "../projeto/tabela.mjs";
import { fecharEpico } from "./epico.mjs";
import { concluirTarefa } from "./tarefas.mjs";
import { umaLinha } from "./texto.mjs";
import { ehFatiaOuBug, ehSustentacao } from "./tipos.mjs";

export const concluir = {
  rotulo: (item) => (ehSustentacao(item) ? "Concluir o atendimento" : "Concluir (MR mesclado)"),
  oferece: (item, { mesclados }) => item.status === "em-andamento" && (ehSustentacao(item) || (ehFatiaOuBug(item) && !!mesclados[item.id])),
  conferir(p) {
    if (p.item.status !== "em-andamento") throw new Error(`${p.item.id} não está em andamento`);
    if (ehSustentacao(p.item)) return conferirAtendimento(p);
    if (ehFatiaOuBug(p.item)) return conferirEntrega(p);
    throw new Error("o épico se conclui com a última fatia");
  },
  mudar(p, { mr, virada }) {
    if (ehSustentacao(p.item)) concluirAtendimento(p); else concluirEntrega(p, mr, virada);
    return `${p.item.id} concluir`;
  },
};

/** Quem atende declara resolvido. */
function conferirAtendimento(p) {
  p.exigirEquipe();
  const dono = semValor(p.item["responsável"]) ? p.responsavel : p.item["responsável"];
  if (dono !== p.usuario.usuario) throw new Error(dono ? `o atendimento é de ${dono}: conclui quem atende` : "o atendimento está sem responsável");
  if (p.documento("registro") === null) throw new Error(`o item não tem registro em ${p.pasta}/sustentacao/`);
  return {};
}

function concluirAtendimento(p) {
  const { dados, item } = p;
  // a resposta vai para o corpo do registro: sem título de seção no meio
  const resposta = String(dados.resposta ?? "").replace(/\r/g, "").replace(/^#+[ \t]*/gm, "").trim().slice(0, 4000);
  if (!resposta) throw new Error("escreva a resposta enviada, sem dado que identifique pessoas");
  p.mudarDocumento("registro", { resposta });
  p.naLinha((l) => { l.status = "concluida"; l.concluida_em = p.hoje; });
  concluirTarefa(p, "atendimento");
  const origem = item.obs?.match(new RegExp(`origem (${ID_FONTE})`))?.[1];
  if (partesDoId(origem)?.serie === "ft") p.avisar(`a ${origem} pode seguir: quem desenvolve tira o ${item.id} do Em aberto do status dela`);
  p.avisar("com ELM, finalize a tarefa pela sa-elm.finalizar");
}

/** O MR já foi mesclado. No item da virada de uma migração, o farol que não está verde pede a confirmação da pessoa. */
function conferirEntrega(p) {
  p.exigirDesenvolvedor();
  const mr = p.mesclados?.[p.item.id];
  if (!mr) throw new Error(p.mesclados ? "o MR do item ainda não foi mesclado: a conclusão vem depois do merge" : "não deu para conferir o MR do item");
  const v = situacaoDaVirada(p.raiz, p.pasta, p.item.id, tabela(p.ler(p.arquivoDoBacklog), "id"), p.hoje);
  if (!v || v.farol === "verde") return { mr };
  return { mr, virada: v, alerta: { farol: v.farol, titulo: v.titulo, linhas: v.linhas, botao: v.botao, motivo: true, visto: sabiaNaVirada(v) } };
}

function concluirEntrega(p, mr, virada) {
  if (virada) aceitarDesvioDaVirada(p, virada);
  const data = ehData(mr.em) ? mr.em : p.hoje;
  p.naLinha((l, ls) => { l.status = "concluida"; l.concluida_em = data; fecharEpico(p, ls, data); });
  concluirTarefa(p, "desenvolvimento", { data });
  p.avisar("o archive da spec, a publicação no ELM e a worktree seguem pela sa-desenvolver.encerrar");
}

/** A virada nunca é impedida: fica anotado quem aceitou, quando e o que a janela mostrava. */
function aceitarDesvioDaVirada(p, v) {
  const { dados, item, hoje } = p, eu = p.usuario.usuario, agoraFalta = sabiaNaVirada(v), visto = umaLinha(dados.visto, 20000);
  const sabia = visto === agoraFalta ? visto : `${visto || "a lista não foi mostrada"}; ao gravar: ${agoraFalta}`;
  p.gravar(v.arquivo, comDesvioDaVirada(p.textoAtual(v.arquivo), { id: item.id, em: hoje, por: eu, farol: v.farol, sabia, motivo: umaLinha(dados.motivo, 300) }));
  p.naLinha((l) => p.comentarNaObs(l, `virada com farol ${v.farol}, desvio aceito por ${eu} em ${hoje}`));
  p.avisar(`${v.titulo}: o desvio ficou registrado no ${v.arquivo.split("/").at(-1)}`);
}
