// O texto do `sabia -h`, por comando.
import { VERSAO } from "./versao.mjs";
import { LIMITE_DESCRICAO } from "../instalacao/descricao.mjs";

const FONTE = "[--fonte <pasta|url-git>[@ref]]";

const TK = "<nome>[@versao] | <url-git|pasta>[@ref][#subpasta]";

// [uso, o que faz, opções]: o `<cmd> -h` de todo comando, também dos que ficam fora do menu
const USO = [
  ["sabia instalar", "na raiz do projeto: as skills compiladas em .agents/skills/ e os MCPs do Kiro e do opencode, só no projeto sem o Sabiá (já instalado: diz a versão e a mais recente e manda ao sabia atualizar; os toolkits ficam no sabia toolkits)", `[-a kiro,opencode] [-y] [--projeto <pasta>] ${FONTE} [--forcar] [--sem-mcp]`],
  ["sabia atualizar", "leva o Sabiá do projeto à versão deste sabia: skills, versões dos MCPs, o agentes.json no formato novo, os agentes e as seções geradas do sabia.md, sem perguntar (só o que não resolve fica para a pessoa); com -a, acrescenta a ferramenta; no projeto do Sabiá 2, cadastra a equipe com a sigla, move os ADRs para .sabia/adr/, passa o pa do ELM para ccm.equipes.<sigla> e gera a orientação .sabia/migracao-v3.md (não troca id, não reescreve histórico); no fim, faz o commit só do que ele mesmo mudou, sem push", `[-a kiro,opencode] [-y] [--sigla <sigla>] [--projeto <pasta>] ${FONTE} [--forcar] [--sem-mcp] [--sem-commit]`],
  ["sabia desinstalar", "tira o Sabiá do projeto (com -a, só os MCPs daquela ferramenta)", "[-a kiro,opencode] [-y] [--projeto <pasta>] [--forcar] [--global]"],
  ["sabia toolkits", "no terminal, o menu dos toolkits (listar, instalar, atualizar, remover, índice); em pipe, a lista", "[listar|ls] [--json] [--indice <url-git|pasta>]   (listar, ls ou --json: só a lista)"],
  ["sabia toolkits instalar", "instala no projeto: baixa, liga e regenera os agentes", `[${TK} …] [-y] [--indice <url-git|pasta>]   (apelido i; sem nome, no projeto: as versões dele; fora de um projeto, só baixa)`],
  ["sabia toolkits atualizar", "leva os toolkits do projeto à última versão", "[<nome> …] [-y] [--indice <url-git|pasta>]   (sem nome: todos os do projeto)"],
  ["sabia toolkits indice", "configura os índices de toolkits (~/.sabia/indices.json); o público, com as receitas do ECC, vem no Sabiá", "[<url-git|pasta>] | rm <url-git|pasta>   (sem nada: lista os configurados)"],
  ["sabia toolkits remover", "tira do projeto; a versão sai da máquina se ninguém mais usar", "[<nome>[@versao] …] [-y]   (apelido rm; fora de um projeto: apaga da máquina)"],
  ["sabia equipe", "a equipe ativa (sigla, pasta de planejamento, modo, escopo, meta e prazo do escopo fechado, o arquivo das linhas do trabalho, branch base, padrão do id) e por onde ela foi resolvida (só lê)", "[--equipe <sigla>] [--id <id>] [--json] [--projeto <pasta>]\n" +
    "      a ordem: --equipe, a sigla do --id, a única equipe, a ativa do perfil desta máquina (sabia perfil); sem o perfil, o código 2, com as candidatas"],
  ["sabia perfil", "o perfil desta máquina (.sabia/local/perfil.json, fora do git): o seu usuário do GitLab, as suas equipes, a ativa e a autonomia que você prefere; com uma opção, grava", "[--usuario <usuário do GitLab>] [--equipes <sigla>,<sigla>] [--ativa <sigla>] [--autonomia \"IA supervisionada\"|\"IA autopilot\"|manual] [--json] [--projeto <pasta>]\n" +
    "      sem opção, mostra (código 2 sem o arquivo); grava juntando ao que já há; --ativa troca a equipe da conversa e a acrescenta às suas, se faltar"],
  ["sabia equipes", "as equipes do projeto: sigla, pasta de planejamento e branch base (só lê)", "[listar|ls] [--json] [--projeto <pasta>]"],
  ["sabia equipes adicionar", "cadastra outra equipe: cria a pasta de planejamento dela e, na segunda, move o da primeira para a subpasta com a sigla (git mv); deixa tudo no índice, sem commit", "<sigla> [--nome <nome>] [--base <branch>] [--integracao <branch>] [-y] [--projeto <pasta>]\n" +
    "      no terminal, pergunta o que falta; com -y, a --base é obrigatória. Recusa com alteração sem commit no que ele muda ou com arquivos soltos entre as pastas das equipes"],
  ["sabia repos", "os repositórios do projeto: a pasta nesta máquina, a branch base e a situação (só lê)", "[listar|ls] [--json] [--projeto <pasta>]"],
  ["sabia repos clonar", "traz os repositórios que faltam, no caminho do agentes.json e na branch base da equipe ativa", "[<nome> …] [--equipe <sigla>] [--projeto <pasta>]   (sem nome: todos)\n" +
    "      quem já tem o repositório noutra pasta diz qual em .sabia/local/repositorios.json: {\"frontend\": \"~/codigo/frontend\"}"],
  ["sabia repos atualizar", "git fetch em cada um; o que está parado na branch base, sem nada seu, avança até o remoto", "[<nome> …] [--projeto <pasta>]   (nunca junta nem descarta trabalho: noutra branch, só busca)"],
  ["sabia status", "o estado do fluxo da equipe em JSON, para bots e scripts (só lê)", "[--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa) [--todas] (uma entrada por equipe)\n" +
    "      com várias equipes, faz um git fetch: confere no remoto os itens de outra equipe que impedem os desta, e avisa quais desta foram citados por outra"],
  ["sabia roadmap", "o Acompanhamento: a página gerencial, só leitura, de todas as equipes (o avanço no mês, na quinzena ou na semana, a previsão, os avisos e o Gantt das releases), lida da branch base de cada uma no remoto; mostra o link, e Ctrl+C encerra", "[--projeto <pasta>] [--porta <n>] (padrão: 4791, e 4781 com --rede; ocupada, uma livre) [--rede] [--json [--equipe <sigla>] [--todas]]\n" +
    "      um cartão por projeto, com o avanço, o prazo, a previsão, as entregas e os avisos, e no fim o Gantt das releases de todas\n" +
    "      cada release com o avanço, o estado, o prazo (atrasada: passou do Fim sem a conclusão; em risco: a previsão depois do Fim) e a previsão por Monte Carlo (a data de 85% de chance, sorteando as sprints fechadas; no modo kanban, as semanas), com o farol contra o Fim\n" +
    "      sem acesso ao remoto, a equipe aparece não atualizada, com o que a máquina tem\n" +
    "      --json: o roadmap da equipe (padrão: a ativa), da pasta desta máquina, com os itens sem release e os avisos; com --todas, o de todas as equipes, do remoto"],
  ["sabia cronograma", "as precedências dos itens (a coluna depende de do backlog) e o cronograma do projeto de escopo fechado: o caminho crítico e em que sprint ou semana cada item entra", "[--validar | --propor | --refazer | --abrir | --efeito <P|M|G|id> [--release <nome>]] [--inicio <data>] [--gravar] [--nova-base] [--json] [--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa)\n" +
    "      --validar só confere (ciclo, id que não existe, cronograma velho) e sai com 1 se houver erro; vale também no escopo aberto\n" +
    "      --propor monta o primeiro plano; --refazer redistribui o que falta e mostra o que muda. Nenhum grava sem --gravar\n" +
    "      --abrir mostra o que entra na sprint ou semana de hoje (ou na de --inicio): os atrasados primeiro, os previstos e quem ainda espera\n" +
    "      --efeito diz o que um item faz com o fim do projeto: o tamanho de um item novo, com a release dele, ou o id de um que já está no backlog\n" +
    "      --inicio: de quando o plano parte (padrão: a data do plano gravado que ainda não começou, ou hoje)\n" +
    "      --gravar escreve o cronograma.md, sem commit; a linha de base, o plano aprovado no início, só troca com --nova-base, por quem tem produto\n" +
    "      a vazão e a duração por tamanho são as medidas (3 sprints ou 4 semanas fechadas); antes disso, a vazao_inicial e o dias_por_tamanho do acordos.json"],
  ["sabia projeto", "planeja o projeto de escopo fechado inteiro, de um rascunho: os épicos, as fatias, as releases, o cronograma e a linha de base", "<rascunho.md> [--inicio <data>] [--gravar] [--json] [--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa)\n" +
    "      o rascunho tem duas tabelas: Release | Dentro de | Objetivos e Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte\n" +
    "      a Ref é provisória (E1, F1) ou o id de um item que já está no backlog; quem monta o rascunho com você é a sa-planejamento.projeto\n" +
    "      sem --gravar, mostra o plano, o caminho crítico, se cabe no prazo e o que faria caber; com ele, escreve tudo, sem commit (só quem tem produto)\n" +
    "      --inicio: quando a primeira sprint ou semana começa (padrão: a do plano gravado que ainda não começou, ou hoje)\n" +
    "      com a linha **Extração:** <pasta>, o projeto sai do Reversa: exige toda regra 🟢 num item, no \"já existe\" ou no \"não vai\", e toda lacuna 🔴 com dono"],
  ["sabia planilha", "o projeto numa planilha .xlsx, para enviar: os itens, o cronograma, as releases, as perguntas e, na migração, o mapa e a conferência", "[<arquivo.xlsx>] [--json] [--projeto <pasta>] [--equipe <sigla>]   (padrão: .sabia/local/planilha-<data>.xlsx)"],
  ["sabia planilha ler", "a planilha que voltou preenchida: mostra o que muda (resposta, dono e prazo das perguntas, prioridade e release dos itens, confirmação do \"não vai\")", "<arquivo.xlsx> [--gravar] [--conflito planilha|projeto] [--json] [--projeto <pasta>] [--equipe <sigla>]\n" +
    "      --gravar escreve no projeto, sem commit (só quem tem produto); sai com 1 se há conflito sem escolha ou valor que não vale"],
  ["sabia relatorio", "o relatório para a direção: uma página só, para imprimir ou salvar em PDF, com o farol, quanto andou, o burn-up, as releases, o entregue no período, o que está pegando e as próximas (só lê)", "[--desde <data>] [--json] [--projeto <pasta>] [--equipe <sigla>]\n" +
    "      grava em .sabia/local/relatorio-<data>.html e abre no navegador; qualquer pessoa gera, e o painel tem o mesmo, no Andamento\n" +
    "      --desde: o início do que conta como entregue (padrão: o do último período fechado); --json: os dados, sem a página\n" +
    "      sem id de regra, de fatia nem nome de pessoa; \"atrasado\" e \"em risco\" no cabeçalho, pelo prazo do projeto"],
  ["sabia reversa inventario", "o que a extração do Reversa tem: as units, as regras pela confiança (🟢 🟡 🔴), as perguntas abertas e as divergências (só lê)", "[<pasta>] [--unit <nome>] [--confronto <arquivo.md>] [--json] [--projeto <pasta>]\n" +
    "      sem a pasta: a da linha Documentação do legado do sabia.md ou a do .reversa/state.json\n" +
    "      --unit mostra uma unit com cada regra, requisito, critério de aceite, pergunta e divergência; \"sem unit\", as que nenhuma cita\n" +
    "      --confronto: a tabela que diz, regra a regra, o que o sistema novo já faz (padrão: o confronto*.md ou cruzamento*.md da raiz da extração)"],
  ["sabia reversa migracao", "o que o time de migração do Reversa deixou além das regras: escopo, módulos e dados do antigo para o novo, telas, riscos e virada, e o que falta rodar (só lê)", "[<pasta>] [--json] [--projeto <pasta>]"],
  ["sabia reversa grade", "a grade grupo × categoria do molde da migração, com as casas vazias e as regras sem casa; sem o molde, o que dá para agrupar (só lê)", "[<pasta>] [--por <modo>] [--molde <arquivo.md>] [--confronto <arquivo.md>] [--json] [--projeto <pasta>] [--equipe <sigla>]\n" +
    "      --por: \"processo no destino\" · \"processo na origem\" · \"arquivos no destino\" · \"arquivos na origem\"\n" +
    "      --molde: outro molde, como o da migração anterior; sai com 1 se há casa vazia sem resposta ou regra sem casa"],
  ["sabia reversa mapa", "o mapa de-para: cada regra com o lugar no legado, a decisão, o item, o lugar no sistema novo, a prova e o estado", "[<pasta>] [--gravar] [--json] [--projeto <pasta>] [--equipe <sigla>]   (--gravar escreve o mapa-migracao.md, sem commit)"],
  ["sabia reversa batimento", "a conferência final com o legado, ou com a versão anterior na atualização de versão: quantas regras ou cenários estão provados, por grupo, e quais faltam", "[<pasta>] [--aceitar [--motivo <texto>]] [--gravar] [--json] [--projeto <pasta>] [--equipe <sigla>]   (mostra o farol e não impede a virada; --aceitar registra o desvio, com quem aceitou e o que faltava; --gravar refaz o mapa, na migração pelo Reversa)"],
  ["sabia reversa atualizar", "o Reversa mudou: compara a extração de hoje com a que o projeto usou e diz o que mudou e em quais itens", "[<pasta>] [--gravar] [--json] [--projeto <pasta>] [--equipe <sigla>]\n" +
    "      --gravar troca a foto e refaz o mapa, sem commit; a prova da regra que mudou deixa de valer"],
  ["sabia reversa devolver", "o que o projeto descobriu sobre a extração (respostas, diferenças, regras que faltavam), em Markdown, para levar ao Reversa (só lê)", "[<pasta>] [--projeto <pasta>] [--equipe <sigla>]"],
  ["sabia reversa anterior", "o que o mapa de outra migração ensina a esta: o que não foi levado, o que já foi construído e o que é comum (só lê)", "<mapa-migracao.md> [<pasta>] [--json] [--projeto <pasta>]"],
  ["sabia reversa sincronia", "confere os arquivos da migração uns com os outros (a extração, a cobertura, o molde, o confronto, as provas, o mapa, o backlog e as fichas) e diz o que acertar (só lê)", "[--json] [--projeto <pasta>] [--equipe <sigla>]"],
  ["sabia reversa cobertura", "confere, no projeto que saiu do Reversa, se toda regra 🟢 continua num item aberto ou entregue, no \"já existe\" ou no \"não vai\" (só lê)", "[<pasta>] [--json] [--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa)\n" +
    "      lê o cobertura.md do planejamento e o backlog: o que o item cancelado cobria volta a faltar; sai com 1 se falta algo"],
  ["sabia metricas", "as métricas da sprint, as de fluxo e o histórico da equipe em JSON, calculados das sprints (no modo kanban, do kanban.md) e do backlog (só lê)", "[--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa) [--todas] (por equipe, lado a lado, sem somar a vazão) [--sprint \"<AAAA>/Sprint <nn>\"] (padrão: a aberta) [--md] [--cfd]\n" +
    "      da sprint: conclusão, vazão contra a prevista, lead time, SLE, reserva de capacidade e as entregas\n" +
    "      do histórico: a vazão de cada sprint, a média das três últimas fechadas e a duração do desenvolvimento por tamanho (mediana e percentil 85)\n" +
    "      do fluxo, por sprint fechada ou, no modo kanban, por semana: a vazão, quantos itens cabem no próximo período, o cycle time, o envelhecimento e o tempo em revisão\n" +
    "      --md imprime a seção ## Métricas do sprint-<nn>.md, pronta para gravar (não há no modo kanban)\n" +
    "      --cfd acrescenta o fluxo acumulado: por dia, quantas fatias e bugs havia em cada etapa, pelo histórico do backlog.md no git"],
  ["sabia planejamento conferir", "confere o backlog, a equipe, os acordos, o roadmap e as sprints pelas regras do Sabiá, as mesmas da carga inicial do aplicativo; na migração do legado, --gravar põe o id nas perguntas, descobertas e casas do molde que ainda não têm, sem commit", "[--gravar] [--json] [--todas] [--equipe <sigla>] [--projeto <pasta>]\n" +
    "      sai com 0 (pronto) ou 1 (há pendência); no item encerrado, o que falta é só aviso"],
  ["sabia tags", "as tags do backlog da equipe, com quantos itens usam cada uma e os pares que parecem a mesma; confere a tag nova e junta duas", "[--projeto <pasta>] [--equipe <sigla>] [--json] [--parecidas <tag…>] [--juntar <de> <para>]\n" +
    "      --parecidas <tag…>: para cada tag, as já gravadas que parecem ela (até 3, as mais usadas primeiro): o agente pergunta se usa uma delas ou cria a nova\n" +
    "      --juntar <de> <para>: troca a tag em todos os itens, num commit na branch base, com push (qualquer pessoa da equipe)"],
  ["sabia painel", "as páginas do time num endereço só: o quadro Kanban, as telas do projeto e, no modo scrum, a review e a retrospectiva; mostra o link, e Ctrl+C encerra", "[--projeto <pasta>] [--equipe <sigla>] [--porta <n>] (padrão: 4790, e 4780 com --rede; ocupada, uma livre) [--rede]\n" +
    "      --rede escuta na rede local e mostra o link para o time: pela rede o quadro só mostra, quem grava é quem abriu o painel\n" +
    "      Quadro: desenha o JSON da `sabia status`; as colunas (ordem, nome, oculta e cor) e o nome dos grupos vêm de .sabia/config/kanban.json, que a própria página gera\n" +
    "      grava (item novo, impedir, liberar, cancelar, sprint e backlog, prioridade e as transições sem agente: triagem,\n" +
    "      aprovações do pitch, do PRD e da ficha, assumir e concluir) com commit e push na branch base,\n" +
    "      para quem é do equipe.json pelo .sabia/local/perfil.json (sem ele, no terminal, o painel pergunta antes de abrir); fora da branch base ou com alteração pendente, só mostra\n" +
    "      o clique no card abre a página do item (ficha, na fatia e no bug as abas Requisitos, Spec e Protótipos, com os requisitos que o item muda, os\n" +
    "      documentos da spec e as versões do protótipo com as capturas das telas num leitor, só leitura, timeline e o botão do próximo passo, que abre o agente num terminal\n" +
    "      na página, só na própria máquina); o terminal usa o node-pty instalado por você (npm i -g node-pty), achado no\n" +
    "      projeto, no npm global ou na pasta da variável SABIA_NODE_PTY\n" +
    "      as abas Entregas, Roadmap, Equipe, Backlog (itens, atas, requisitos e glossário), Lições aprendidas, Acordos e Projeto só mostram, e cada uma aparece quando o projeto tem\n" +
    "      o arquivo dela: a equipe com a capacidade da sprint atual e as ausências, os acordos contra o quadro de agora (WIP, SLE, reserva de capacidade),\n" +
    "      as entregas (o ritmo, onde o trabalho está parando e cada sprint), o roadmap com o avanço, o prazo e a previsão do projeto ou de cada release,\n" +
    "      as Regras aprendidas (as da equipe e as do repositório) e as lições à espera, o índice dos documentos (cada item leva à página dele) com o leitor das atas e do glossário, e o projeto\n" +
    "      (a configuração do .sabia/config, os comandos do .sabia/sabia.md, e as personalizações do fluxo)\n" +
    "      com várias equipes, cada uma em /<sigla>/ (o seletor do topo troca; com --equipe abre direto nela, sem ele a página inicial pergunta qual, com a ativa do perfil marcada), gravando só na base dela; o roadmap de todas é o `sabia roadmap`\n" +
    "      no modo kanban (modo no acordos.json) não há sprint, review nem retrospectiva: as telas contam por semana, e com o escopo fechado a aba Roadmap traz o burn-up do projeto\n" +
    "      Review e Retrospectiva, só no modo scrum (no ⋯ ao lado do seletor Sprint, no quadro): só começam no botão Iniciar, de quem abriu o painel, na máquina dele; ele é o apresentador\n" +
    "      e libera as etapas; o sprint-<nn>.md só muda no botão Publicar, na última etapa (pede a mensagem, grava a seção e faz o commit e o push)\n" +
    "      na review só o apresentador registra (o feedback de cada entrega, as novas ideias e a repriorização do backlog, de quem tem produto);\n" +
    "      na retrospectiva o time entra pelo link da rede: os pontos e os votos de cada um ficam ocultos até o apresentador liberar\n" +
    "      as sprints passadas abrem só para leitura, pelo seletor Sprint ou pelos atalhos da aba Entregas"],
  ["sabia requisitos situacao", "a situação de cada requisito (em desenvolvimento, falta implementar, falta aprovar, implementado), com quem está, as fatias que o alteraram e o que falta subir ao ELM (só lê)", "[<item> | <requisito> | <funcionalidade>] [--json] [--projeto <pasta>]"],
  ["sabia requisitos novo", "reserva o id e cria o arquivo de um requisito novo na pasta do item; sem --item, direto no oficial, a aprovar", "<HF|UC|REG|MSG|EL|GL|RF|RNF> \"<título>\" --funcionalidade <nome | _comum> [--item <épico | fatia>] [--arquivo <documento antigo.md>] [--fonte <origem> ...] [--equipe <sigla>] [--projeto <pasta>]"],
  ["sabia requisitos abrir", "copia para a pasta do item o requisito que ele vai mudar, tirado do oficial ou do texto do ELM; com outra fatia, não abre", "<requisito> --item <id> [--arquivo <texto.md>] [--visto <modificado_em>] [--titulo \"<título>\"] [--funcionalidade <nome>] [--projeto <pasta>]"],
  ["sabia requisitos reservar", "a fatia vai começar: copia os requisitos da ficha e os reserva para ela; se algum está com outra fatia, para e diz qual", "<fatia> [--projeto <pasta>]"],
  ["sabia requisitos aprovar", "grava quem aprovou, a marca do texto e a versão (o comportamento mudou: 1.0 → 2.0)", "<item | requisito…> [--item <id>] [--so-texto] (1.0 → 1.1) [--implementado] (documenta o que o sistema já faz) [--mesclado] (o oficial mudou depois da cópia, e os dois foram juntados) [--sem-conferir] (o ELM não respondeu) [--equipe <sigla>] [--projeto <pasta>]"],
  ["sabia requisitos levar", "leva os requisitos do item ao oficial, sem commit: os do épico com o PRD aprovado, os da fatia com o MR mesclado", "<item> [--funcionalidade <nome>] [--projeto <pasta>]"],
  ["sabia requisitos soltar", "o item foi cancelado ou deixou o requisito: a cópia dele sai, o oficial fica", "<item> [<requisito>…] [--projeto <pasta>]"],
  ["sabia requisitos desfazer", "ninguém vai implementar o que foi aprovado: o novo sai do oficial, e o alterado volta ao texto anterior", "<épico | requisito…> [--projeto <pasta>]"],
  ["sabia requisitos vigente", "o texto que o sistema cumpre hoje, mesmo com outro já aprovado e ainda sem implementar (só lê)", "<requisito> [--projeto <pasta>]"],
  ["sabia requisitos de", "os requisitos que um código cumpre, pelo campo codigo (só lê)", "<arquivo ou pasta>… [--json] [--projeto <pasta>]"],
  ["sabia requisitos ligar", "anota no requisito o código que o cumpre; o texto e a aprovação não mudam", "<requisito> <arquivo>… [--tirar <arquivo,…>] [--titulo \"<título>\"] (o que só está no ELM) [--projeto <pasta>]"],
  ["sabia requisitos conferir", "o código que o item mudou contra os requisitos ligados e a ficha: o que está fora dela aparece primeiro (só lê)", "<item> [--json] [--projeto <pasta>]"],
  ["sabia requisitos diferenca", "o que mudou no projeto e o que mudou no ELM desde a última vez que eram iguais (só lê)", "<requisito> [--arquivo <texto do ELM.md>] [--projeto <pasta>]"],
  ["sabia requisitos trazer", "o texto do ELM passa a ser o oficial; com --juntado, o que a pessoa escolheu dos dois lados", "<requisito> [--arquivo <texto do ELM.md> --visto <modificado_em>] [--juntado <texto.md>] [--so-texto] [--projeto <pasta>]"],
  ["sabia requisitos antigos", "os documentos de docs/ que parecem requisito e estão fora do padrão (só lê)", "[--json] [--projeto <pasta>]"],
  ["sabia requisitos corpo", "o texto que sobe ao ELM, sem o cabeçalho e com os links", "<requisito> [--json] [--projeto <pasta>]"],
  ["sabia requisitos publicado", "depois de subir ao ELM: anota o número e a versão, e o implementado sai do projeto (o código ligado fica no codigo.json)", "<requisito> [--item <id>] (a cópia dele, na especificação manual) [--elm <número>] [--visto <modificado_em>] [--projeto <pasta>]"],
  ["sabia requisitos delta", "só no OpenSpec: monta o specs/<funcionalidade>/spec.md do item com o texto completo", "<item> [--projeto <pasta>]"],
  ["sabia entrada", "a entrada comum de quem pega um item: os fatos dele (tipo, status, branch, spec, responsável) e o primeiro caso que casa (não registrado, terminal, impedido, papel, branch), com a pergunta a fazer (só lê)", "<id | número do EWM | DEV <n>> --fluxo <skill.fluxo> [--equipe <sigla>] [--projeto <pasta>] [--framework <pasta>]\n" +
    "      sai com 0 (segue), 2 (há uma pergunta à pessoa) ou 3 (pare)"],
  ["sabia gravar preparar", "leva a sessão à branch base da equipe e a põe em dia com o remoto, antes de o fluxo gravar; o que precisa do sim da pessoa sai como pergunta, com o comando do sim", "[<arquivos já escritos pelo fluxo>] [--rebase] [--publicar | --sem-publicar] [--id <id> | --equipe <sigla>] [--projeto <pasta>]\n" +
    "      sai com 0 (pronto, com os próximos ids), 2 (há uma pergunta à pessoa) ou 3 (parou, de volta à branch anterior); nunca faz stash, reset --hard, --force nem merge"],
  ["sabia gravar commit", "o commit direto na branch base, só dos arquivos ditos e nunca do planejamento de outra equipe", "\"<mensagem>\" [<arquivos>] (sem eles, o que já está no índice) [--ficar] (não volta à branch anterior) [--id <id> | --equipe <sigla>] [--projeto <pasta>]"],
  ["sabia gravar publicar", "o push da branch base, com o sim da pessoa, e a volta à branch anterior", "[--rebase] [--ficar] [--id <id> | --equipe <sigla>] [--projeto <pasta>]"],
  ["sabia gravar voltar", "a volta à branch anterior, com o commit local", "[--id <id> | --equipe <sigla>] [--projeto <pasta>]"],
  ["sabia loop iniciar", "abre o passo de um fluxo do item no .sabia/local/loop-<id>.json (só a sessão principal; o agente nunca edita o arquivo): tentativa nova na primeira vez, depois de uma tentativa encerrada, com o passo anterior interrompido ou com --retomar", "<id> --fluxo <skill.fluxo> --passo <passo> [--tarefa N.M|R<n>] [--subagente <skill.fluxo[.passo]>] [--autonomia \"IA supervisionada\"|\"IA autopilot\"|manual] [--retomar] [--projeto <pasta>]\n" +
    "      a autonomia é do fluxo, gravada na primeira vez: --autonomia vale sobre o status.json (a especificação sempre a passa); a Fase vem do status.json, a branch do git, o status do backlog.md e o disjuntor do acordos.json\n" +
    "      na IA autopilot do desenvolvimento, sai com 3 quando o disjuntor parou o item (teto de tentativas, ou o paralelo da máquina)"],
  ["sabia loop fechar", "fecha o passo aberto do item (com --fluxo, o desse fluxo); na IA autopilot do desenvolvimento, confere o disjuntor (reprovações seguidas e horas)", "<id> [--fluxo <skill.fluxo>] [--saida \"<chave exata das saídas do passo>\"] [--fecho \"<última linha do revisor ou do verificador>\"] [--projeto <pasta>]   (sai com 3 quando grava o teto)"],
  ["sabia loop mostrar", "o loop do item: as tentativas de cada fluxo, as durações, as contas do disjuntor e o passo interrompido (só lê)", "<id> [--json] [--projeto <pasta>]"],
  ["sabia loop resumo", "a Execução do item no encerrar: com --json, o campo execucao do status.json; sem ele, a linha da mensagem do squash (trivial)", "<id> [--json] [--projeto <pasta>]"],
  ["sabia loop apagar", "apaga o .sabia/local/loop-<id>.json, no encerrar, depois do resumo", "<id> [--projeto <pasta>]"],
  ["sabia agentes gerar", "gera os agentes do projeto; sem --gravar, só mostra o que muda", "[--gravar] [-a kiro,opencode] [--projeto <pasta>] [--config <arquivo>] [--framework <pasta>]"],
  ["sabia skills validar", `confere a description de cada SKILL.md do projeto contra o limite de ${LIMITE_DESCRICAO} caracteres do formato de skills (acima disso o Kiro e o opencode pulam a skill); sai com 1 se alguma passa (só lê)`, "[<pasta> …] [--json] [--projeto <pasta>]   (sem pasta: .agents/skills, .kiro/skills e .opencode/skills)"],
  ["sabia skills medir", "as palavras que o agente lê por fluxo (o SKILL.md da skill e os passos) e na trilha (com os fluxos chamados), e os \"Pare se\" que não dizem nada: a régua da simplificação (só lê)", "[<sa-x | sa-x.fluxo>] [--json] [--framework <pasta>]"],
  ["sabia skills copiar <id>", "a cópia para customizar, em .sabia/fluxo/ ou .sabia/template/: a base e o corpo compilado, com os links relativos à pasta da cópia", "<sa-x.f.p | sa-x/nome.md | requisitos/template-<tipo>.md | <template de toolkit>> [--projeto <pasta>] [--framework <pasta>]"],
  ["sabia skills base <id>", "a base de uma cópia (o sha do passo ou do template original), para gravar na cópia ao fundir", "<sa-x.f.p | sa-x/nome.md | requisitos/template-<tipo>.md | <template de toolkit>> [--projeto <pasta>] [--framework <pasta>]"],
  ["sabia rota <arquivo>", "explica a rota de um arquivo", "o passo com desvio de toolkit, o dono, o toolkit, o motivo e as travas\n" +
    "  sabia rota <tasks.md>#<tarefa>     o mesmo pelos arquivos que a tarefa (#2, #2.1) cita; sem casar, o texto dela\n" +
    "  sabia rota --fluxo <skill.fluxo>   o fluxo resolvido no projeto (tabela, grafo ASCII e Mermaid)\n" +
    "  sabia rota --mapa                  as arestas entre fluxos (chama e passagens), em Mermaid\n" +
    "      [--projeto <pasta>] (padrão: a atual) [--framework <pasta>] (padrão: o do pacote, na versão instalada)"],
];

// o menu (`sabia`, `sabia -h`): só o que a pessoa chama; o resto é dos agentes e do painel, e responde ao `<cmd> -h`
const MENU = [
  ["instalar", "instala o Sabiá neste projeto"],
  ["atualizar", "leva o Sabiá do projeto a esta versão"],
  ["desinstalar", "tira o Sabiá do projeto"],
  ["toolkits", "instala, atualiza ou remove toolkits"],
  ["painel", "abre o painel da equipe no navegador"],
  ["roadmap", "abre o acompanhamento de todas as equipes"],
  ["planilha", "grava o projeto numa planilha .xlsx"],
  ["planilha ler", "lê a planilha que voltou preenchida"],
  ["relatorio", "grava o relatório para a direção, para imprimir"],
  ["planejamento conferir", "confere o planejamento antes de levar o projeto ao aplicativo"],
];

// [a flag como aparece no USO, a linha]: o `<cmd> -h` mostra só as que o comando aceita
const OPCOES = [
  ["[-a", "  -a, --alvo      as ferramentas (kiro, opencode); sem ela, as do projeto ou as detectadas"],
  ["[-y]", "  -y, --sim       sem perguntas: as ferramentas detectadas e todo confirm vale como sim (sem terminal, é obrigatório)"],
  ["[--forcar]", "  --forcar        sobrescreve ou apaga o que não foi instalado pelo Sabiá ou foi alterado à mão (sem ela, a cópia alterada fica: ✎)"],
  ["[--sem-commit]", "  --sem-commit    não faz o commit do que o atualizar mudou"],
  ["[--sem-mcp]", "  --sem-mcp       não mexe nos MCPs (.kiro/settings/mcp.json, opencode.json)"],
];

export const AJUDA = `sabia ${VERSAO} — instala o Sabiá no projeto, para o Kiro e o opencode, e os toolkits dele

${MENU.map(([c, o]) => `  ${`sabia ${c}`.padEnd(29)}${o}`).join("\n")}
  -y sem perguntas · -h ajuda do comando · -v versão

No projeto: as skills em .agents/skills/, os MCPs em .kiro/settings/mcp.json e
opencode.json e o registro em .sabia/instalacao.json. Em ~/.sabia/: os toolkits baixados e os índices.

na raiz do projeto: npx sabia instalar`;

/** `sabia <cmd> -h`: as linhas do comando (de `sabia toolkits`, todas as do grupo), com as opções; nunca executa nada. */
export function ajudaDe(prefixo) {
  const doCmd = USO.filter(([u]) => u === prefixo || u.startsWith(prefixo + " "));
  const linhas = doCmd.map(([u, o, op]) => `  ${u} — ${o}\n    ${op}`);
  const opcoes = OPCOES.filter(([f]) => doCmd.some(([, , op]) => op.includes(f))).map(([, l]) => l);
  return `uso:\n${linhas.join("\n")}\n\n${opcoes.join("\n")}`.trimEnd();
}
