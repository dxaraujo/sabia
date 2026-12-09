---
{"resumo": "Corpo da regra de negócio (REG): pré-condição, a lógica no bloco da categoria com a condição na forma positiva e a ação; regra simples é uma frase; a referência fica no item em que se aplica."}
---
# Regra de negócio (REG)

Uma regra, testável, com os valores. O mesmo corpo serve ao bloco do `prd.md` e ao arquivo de `elm/`.

```markdown
**Pré-condição:** <quando a regra se aplica>

**Validação:** o sistema verifica se:

- <condição>. REG-<id> <título>, e;
- <condição>.

**Ação:** <o que acontece>. MSG-<id> <título>
```

Regra simples é uma frase declarativa com os valores, sem blocos: `Uma turma tem no máximo **40** inscrições **Confirmadas**.`

O rótulo do bloco é a categoria da regra:

| Bloco | Forma |
|---|---|
| **Validação:** | o sistema verifica se (itens ligados por "e;" ou "ou;"), seguido da **Ação:** |
| **Cálculo:** | fórmula ou tabela de casos; unidades, arredondamento e exemplo numérico quando se aplicarem |
| **Permissão:** | tabela perfil × operação |
| **Status:** | tabela de transições: de · para · quem · condição |
| **Abrangência:** | tabela perfil × o que vê |
| **Temporal:** | período ou prazo, com o calendário (dias corridos ou úteis), seguido da **Ação:** ao vencer |

- **Condição positiva:** a condição diz o que dispara a Ação, como o negócio fala. Não inverta a lógica.
- **Declarativa:** o bloco diz só como a regra é avaliada e o que acontece. O que o processo faz depois (lista de espera,
  reenvio, aviso) fica na HF ou no UC.
- **Atômica:** uma regra por REG. Várias validações ("N° Validação") são várias REG, citadas entre si pelo link.
- **Fonte** obrigatória, em `sources` do frontmatter (`sa-elm/elm-arquivo.md`); no `prd.md`, na linha do bloco. Sem fonte, a
  regra não entra: vai ao Em aberto. A exceção também vem da fonte; a que a fonte não diz vai ao Em aberto.
- **Nomes técnicos:** só com a linha REG com dados técnicos = `sim` na seção Especificação do `.sabia/sabia.md`,
  entre parênteses no próprio item, na forma original (`(TB_TURMA.QT_VAGAS)`). Com `não`, só o rótulo que o
  usuário vê.
- **Mensagem:** pelo id da MSG, na Ação; o texto mora na MSG.
- **Referência:** o link do artefato, sem prefixo, no item em que se aplica, só para baixo: REG, MSG e GL, nunca a HF, a EL ou a ET que
  usam a regra. Existente no ELM → link para o arquivo; novo → só o id provisório.
- Bloco sem conteúdo sai.

## Checklist

- [ ] Fonte em `sources`.
- [ ] Regra simples numa frase, ou Pré-condição, bloco da categoria e Ação.
- [ ] Condição na forma positiva; a Ação com a MSG; nada do passo seguinte do processo.
- [ ] Uma regra só.
- [ ] Sem termo vago (superlativo, subjetivo, "etc.", "se possível", "quando for o caso").

## Validação formal

Conferência mecânica, feita por você a cada edição e antes da aprovação, no bloco do `prd.md` e no arquivo de `elm/`.
Não é leitura por cima: monte a tabela pedida, linha por linha do arquivo, e só então responda cada item. Mostre o
resultado na sessão (`item · ok | falha · linha`). Falha de forma, corrija e confira de novo. Falha que pede conteúdo
(fluxo que falta, desvio sem gatilho, referência a algo que não existe) não se resolve inventando: vai ao Em aberto,
com a recomendação, e o arquivo não segue para a aprovação com ela escondida.

Monte primeiro a tabela da regra: `parte (Pré-condição, cada item do bloco, Ação) · linha · conector · valores e
nomes citados · referências`.

- [ ] **Uma forma só:** ou a frase declarativa, ou Pré-condição, um bloco e a Ação; nunca as duas, nem dois blocos.
- [ ] **Rótulo do bloco:** uma das seis categorias (Validação, Cálculo, Permissão, Status, Abrangência, Temporal),
  escrita igual.
- [ ] **Conectores:** numa lista de condições, todo item menos o último termina em "e;" ou "ou;"; "e" e "ou" no
  mesmo nível só com o agrupamento dito (sub-lista), para a leitura ser uma só.
- [ ] **Ação:** Validação e Temporal têm a Ação; toda saída da condição tem o que acontece.
- [ ] **Tabelas:** todas as linhas com o mesmo número de colunas e nenhuma célula vazia. Status: todo status de "para"
  existe como status do artefato, e nenhum status fica sem transição de entrada ou de saída sem estar dito que é
  inicial ou final. Permissão e Abrangência: todo perfil e toda operação preenchidos.
- [ ] **Cálculo:** toda variável da fórmula é definida, com unidade; o exemplo numérico fecha com a fórmula.
- [ ] **Valores:** todo limite, prazo e quantidade com o número e a unidade; nenhum "N", "X" ou valor a definir.
- [ ] **Completa:** as condições cobrem os casos sem buraco nem sobreposição (limites inclusivos ou exclusivos
  ditos: "até 40" e "acima de 40", nunca dois casos com o 40).
- [ ] **Nomes técnicos:** só entre parênteses e só com REG com dados técnicos = `sim`; o mesmo campo escrito igual
  em todo o texto.
- [ ] **Referências:** toda REG, MSG e GL citada existe (arquivo em `elm/`, vigente, ou id provisório desta fatia
  ou épico), com o título igual ao do artefato; link para arquivo que existe; a regra não cita a si mesma.
- [ ] **Fonte:** cada id de `sources` existe (D-nn na tabela Decisões do documento do item, ATA, requisito).
