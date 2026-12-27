---
{"resumo": "Lê o PRD, pede à sa-pesquisar os fatos do código tocado e monta a tabela de fatias verticais com artefatos afetados, tamanho e dependência."}
---
## Entrada

O `prd.md` aprovado do épico, a ficha dele (requisitos e decisões) e os arquivos dos requisitos (cenários), na branch base.

## Faça

1. **Fatos.** Peça à `sa-pesquisar.pesquisar`, num subagente de contexto novo, cópia deste agente, com a skill
   `sa-pesquisar`, com o `prd.md`, a ficha do épico e a lista provisória, duas respostas: onde entra o gatilho do PRD e que módulos cada
   fatia toca. Os fatos voltam na resposta; nada é gravado. Confira o `git status` antes e depois: a pesquisa não muda
   nada. Sem a ferramenta de subagente, rode a `sa-pesquisar.pesquisar` você mesmo, só em leitura.
2. **Tabela**, com as fatias numeradas F1, F2:

   ```
   | F | Título (comportamento) | Artefatos afetados | Tam. | Depende de |
   |---|---|---|---|---|
   | F1 | Bloquear a conta após 3 tentativas inválidas | HF-acesso-01 · inclui · REG-2101 · altera | M | — |
   | F2 | Desbloquear sozinho após 30 minutos | REG-acesso-02 · inclui | P | F1 |
   ```

   Artefatos afetados: os requisitos da ficha do épico que a fatia toca, com
   `inclui` · `altera` · `exclui`.
3. **Boa fatia.**
   - Vertical: atravessa entrada → regra → dado → saída. A primeira é a mais fina que prova o caminho inteiro, do
     gatilho do PRD até o que o ator observa; as seguintes engrossam.
   - Verificável sozinha: tem cenários do PRD que passam ao fim dela.
   - Cabe em G. Nem fina demais: "o que dá para demonstrar quando ela terminar?" — nada visível → junte com a
     vizinha.
   - Independente quando der: dependência só quando uma precisa do que a outra entrega.
4. **Cobertura.** Todo requisito do PRD fica numa fatia; todo cenário do PRD, em exatamente uma.
5. **Um requisito, uma fatia.** Um requisito fica com uma fatia por vez: corte para cada um cair numa só. Quando não dá, ligue as
   duas com Depende de, e a segunda parte do texto que a primeira deixou. Vale também contra fatia aberta de outro épico
   (`npx sabia requisitos situacao` diz com quem está).

## Saída

A tabela com cobertura completa e a fatia ponta a ponta → passo `perguntar`.

Cobertura incompleta se corrige antes de mostrar.
