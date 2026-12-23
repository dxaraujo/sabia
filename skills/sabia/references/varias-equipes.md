# Várias equipes no mesmo repositório

Cada equipe tem a sua sigla, a sua pasta de planejamento e a sua branch base. O código, a configuração, os ADRs e as Regras aprendidas do
repositório são um só para todas.

| Da equipe | Do repositório |
|---|---|
| `<planejamento>/`: backlog, sprints, `equipe.json`, `acordos.json`, roadmap, fichas, épicos, atas e `regras-aprendidas.md` | `.sabia/sabia.md` e `.sabia/config/` |
| a branch base (ex.: `develop-cor`), onde ela grava o planejamento e para onde vão os MRs dela | a branch de integração, se houver (chave `integracao`) |
| a sigla, em todo id: `cor-ft-031` | `.sabia/adr/` (a sigla no nome diz quem decidiu) e o glossário |
| o time, a categoria, o backlog e as iterações do EWM: `ccm.equipes.<sigla>` no `pa` | o resto do `pa`: servidor, tipos, hora extra |

## Acrescentar uma equipe

Peça **"adicionar a equipe Pagamentos"**, na sessão sem agente e na branch base de uma equipe que já existe. A `sa-setup.equipe` pergunta a sigla,
o nome e a branch base, e roda o `npx sabia equipes adicionar <sigla>`. Na segunda equipe, o planejamento da primeira desce para
uma subpasta com a sigla dela, com `git mv`: nenhum id muda e o histórico acompanha. Antes disso, quem tem commit local no planejamento publica.

A sigla tem de 3 a 10 letras e números, sempre em minúsculas e sem acento, e não muda depois.

## De qual equipe é a conversa

A equipe é, nesta ordem: a que a pessoa disse, a da sigla do id do item, a única do projeto e a `ativa` do perfil desta máquina
(`.sabia/local/perfil.json`, fora do git). Quem trabalha em mais de uma equipe põe todas no perfil e escolhe a ativa;
para trocar, diga **"trabalhar na equipe pag"**. Sem o perfil, a skill começa pela `sa-status.perfil`, que o preenche.
O `npx sabia equipe` mostra qual é a equipe e por quê, o `npx sabia perfil` mostra o perfil e o `npx sabia equipes`
lista todas.

Cada equipe só grava na pasta e na branch base dela.

## O que uma equipe vê da outra

- **Impedimento:** um item pode ser impedido por item de outra equipe (`por pag-ft-012`). O Sabiá lê o backlog dela no remoto e avisa quando o item
  é concluído ou cancelado. Quem libera é a pessoa.
- **Painel:** `sabia painel --equipe <sigla>` abre direto na equipe; sem ele, a página inicial pergunta qual. O seletor do topo troca de
  equipe; o quadro e as telas são sempre de uma.
- **Acompanhamento:** a opção Todas as equipes do seletor, ou `npx sabia roadmap`, abre a página gerencial, só leitura: o avanço de cada
  projeto no mês, na quinzena ou na semana, a previsão, os avisos e o Gantt das releases de todas, lidos da branch base de cada uma no
  remoto; `npx sabia roadmap --json --todas` dá o mesmo em JSON.
- **Métricas:** o `npx sabia metricas --todas` põe as equipes lado a lado.

## Integração

Levar a base de cada equipe para a branch de integração, e trazer a integração para a base, fica fora do fluxo do Sabiá: cada projeto tem o seu
jeito. A base só aceita um tipo de commit de merge, o que vem da integração. O `npx sabia atualizar` faz o commit na branch em que roda e diz as bases
que ainda estão com o Sabiá de antes: leve a atualização a cada uma antes de a equipe voltar a trabalhar.
