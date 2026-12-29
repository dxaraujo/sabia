---
{"resumo": "Investiga na ordem: estrutura, fluxo atual, análogos, reaproveitamento, dados, testes e documentação (spec da fatia → requisitos → specs → ELM), com a extração do Reversa como mapa quando o projeto a tem."}
---
## Entrada

As perguntas e o escopo.

## Faça

Nesta ordem:

1. **Estrutura**: o steering e o glob dos módulos. Com a seção Repositórios no `sabia.md`, investigue também os outros (a pasta
   vem no pedido; sem ela, o Caminho da tabela) e cite os arquivos com o nome do repositório na frente.
2. **Fluxo atual**: do ponto de entrada até o dado, lendo os arquivos.
3. **Análogos**: 1 ou 2, lidos de ponta a ponta com os testes.
4. **Reaproveitamento**: o que já existe e serve. Dependência sem fonte no repositório: antes de Não encontrado, tente o
   pacote de fontes do cache do gerenciador e a inspeção do binário (em Java, `unzip -p` do `-sources.jar` e `javap -p -c`, os comandos que as Regras do fluxo liberam).
5. **Dados**: MCP de banco só em leitura; guarde só a consulta e a contagem, nunca dado real.
6. **Testes**: como rodar os da área (pelos Comandos do `.sabia/sabia.md`) e o que eles já cobrem.
7. **Documentação**: a pasta da spec, a da fatia e os requisitos dela, se houver; `npx sabia requisitos de <arquivos achados>`, o que
   aquele código cumpre, e o oficial (`.sabia/planejamento/requisitos/`); depois as specs do repositório
   (`openspec/specs` e `openspec/changes/archive`, ou `.kiro/specs`); e, com os requisitos no ELM, a pasta local deles
   (`elm_buscar_req_local`, se há uma) e o ELM ao vivo, em leitura.
8. **Extração do Reversa** (só com a linha Documentação do legado no `.sabia/sabia.md`): comece por ela para achar onde
   olhar, pela `traceability/code-spec-matrix.md` e pela pasta da unit que ela aponta (`requirements.md`, `design.md`), e depois confirme no código. Só o 🟢
   conferido entra como fato; o 🟡 e o 🔴 vão para Não encontrado, ditos como vieram. Diga a data da extração. Regras e arquivos: [reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md).

Antes de ler código de uma stack, carregue a skill do toolkit dela, se o agente a tem.

## Saída

Fatos coletados → passo `fatos`.

O que não achou vai para Não encontrado.
