# 3.9.4, entregas 4 e 5: o que já está respondido e o que falta perguntar

Fontes: `docs/planejamento-da-migracao.md` (plano), `docs/plano-3.9.4-decisoes.md` (decisões), D266 (`~/Pessoal/sabia-app/docs/especificacao.md:572`),
modelos do Reversa (`~/Pessoal/sabia-backup-sessao/externos/reversa/agents/*/references/templates/`).

## Entrega 4

### Item 9: a release como marco

Fatos:
- A frase vai em Objetivos; o `roadmap.md` ganha as linhas Prova, Pré-requisitos, Portão e Fonte (plano:190).
- Sem limite de releases na migração; fora dela, de 2 a 5 (decisões:9; `fluxo/sa-planejamento/projeto/passos/releases.md:10`).
- A última é a prova de aceitação: suíte inteira, lote de paridade, homologação e troca (plano:88; D266 nº 3).
- Um épico pode ter fatias em mais de uma release: o `releases.md:11` já diz "a fatia só leva a coluna quando sai em outra".
- Hoje o rascunho só lê Release, Dentro de e Objetivos (`cli/acoes/projeto-do-rascunho/rascunho.mjs:17`; `template/sa-planejamento/projeto.md:9`),
  e o `roadmap.md` tem Dentro de, Objetivos, Depende de, Início, Fim e Concluída em (`cli/projeto/releases.mjs:26-44`). As linhas novas
  entram nos dois.
- O modelo do Reversa tem uma só lista de pré-requisitos e um só "go / no-go", os da troca inteira
  (`reversa-strategist/references/templates/cutover_plan.md:18-21`, `:46-52`). O risco tem Status (aberto, mitigando, aceito, encerrado)
  e não cita unit (`risk_register.md:17-27`); o leitor já lê os abertos (`cli/migracao/alvo.mjs:78`).

Pergunta P1. **De onde sai o portão (e os pré-requisitos) de uma release que não é a da troca?** O `cutover_plan.md` só tem o da troca.
- A. Da própria prova: o portão é "os cenários da release passando", e os pré-requisitos são as releases de que ela depende. Base: plano:88
  ("traz a prova ... e o portão para passar à seguinte"); `releases.mjs:41` (Depende de). Consequência: só a última leva o `cutover_plan.md`.
- B. O go / no-go e os pré-requisitos do `cutover_plan.md` em toda release. Base: plano:99 (a tabela não restringe à troca). Consequência:
  todas as releases repetem o mesmo portão.
- C. Sem fonte, o agente propõe e pergunta a quem tem `produto`, dizendo que não achou. Base: plano:92 (o caminho do item 10 sem fonte).

Pergunta P2. **Que risco vai a qual release?** O risco não cita unit.
- A. Os riscos abertos e mitigando vão todos ao portão da última release. Base: plano:99; `risk_register.md:27`.
- B. Só à release dos épicos cujas units o risco cita, como no pitch; o que não cita nenhuma não vai a release. Base: decisões:30
  ("cada risco vai só aos épicos cujas units ele cita"). Consequência: quase nenhum risco chega (`plano-3.9.4-entrega-2-conferencia.md:103`).

### Item 10: a ordem pelo fluxo do sistema novo

Fatos:
- As transições já são lidas: `lerAlvo` dá `telas: [{ nome, origem, transicoes }]` (`cli/migracao/alvo.mjs:63`, `:74-75`), do campo
  "Transições de saída" do modelo (`target_screens.md:41`). Hoje só o `reversa migracao` as mostra (`alvo.mjs:101`).
- O `handoff.md` não traz ordem por contexto: só "Implementar bottom-up ... infraestrutura → dados → domínio → aplicação → bordas"
  (`reversa-migrate/references/templates/handoff.md:77-78`). O `target_domain_model.md` não tem campo de dependência: as Entidades têm
  "Aggregate dono" e "Origem no legado" (`target_domain_model.md:30-32`). A ordem padrão do Sabiá já é a mesma do handoff
  (fundação → dados → regras → telas → virada, `fluxo/sa-planejamento/projeto/passos/itens.md:28-29`).
- A tela não diz a que unit ou contexto pertence: a Origem é o arquivo do legado (`target_screens.md:37`). A ligação tela → épico, quando
  a Origem não leva à unit, cai no caminho 3 do item: o agente propõe e pergunta a quem tem `produto`, dizendo que não achou (plano:92).
- A ordem é proposta pelo agente no passo `releases` e decidida por quem tem `produto` (`releases.md:9-19`); o CLI confere que quem o item
  espera não está numa release depois da dele (`releases.md:12`). Nada a perguntar.
