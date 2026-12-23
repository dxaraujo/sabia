---
{"resumo": "Corpo da regra de negócio (REG): um assunto inteiro por arquivo, com quando se aplica, quando não se aplica e a tabela das condições numeradas (R1, R2…); a citação é sempre da regra inteira, REG-2101."}
---
# Regra de negócio (REG)

Um assunto inteiro: tudo o que o sistema confere, calcula ou decide naquele momento. As condições são
numeradas para a leitura; a história, o teste e o código citam sempre a regra inteira (`REG-2101`).

```markdown
**Quando se aplica:** ao confirmar o empréstimo, no balcão ou no site. \
**Não se aplica:** renovação (REG-2110).

**Validação:**

| N | Condição | O que acontece |
|---|---|---|
| R1 | leitor inativo | recusa. MSG-2138 |
| R2 | multa em aberto | recusa. MSG-2139 |
| R3 | já tem **5** livros emprestados | recusa. MSG-2140 |
| R4 | livro emprestado a outro leitor | oferece a reserva. MSG-2141 |
```

O rótulo do bloco é o tipo da regra, e a tabela começa sempre pela coluna `N`:

| Bloco | Colunas depois do N |
|---|---|
| **Validação:** | condição · o que acontece |
| **Cálculo:** | caso · fórmula ou valor · exemplo; unidades e arredondamento abaixo da tabela |
| **Permissão:** | operação · perfis |
| **Status:** | de · para · quem · condição |
| **Abrangência:** | perfil · o que vê |
| **Temporal:** | prazo, com o calendário (dias corridos ou úteis) · o que acontece ao vencer |

- **Um arquivo, um assunto.** Separe só quando outra funcionalidade usa a mesma regra sozinha, ou quando são assuntos
  diferentes. Uma regra por condição espalha a validação em arquivos que ninguém vê juntos.
- **O número não muda.** Condição nova ganha o próximo; a que sai deixa o número vago.
- **Ordem:** quando importa qual condição vale primeiro, diga abaixo da tabela.
- **Condição positiva:** a condição diz o que dispara o resultado, como o negócio fala. Não inverta a lógica.
- **Declarativa:** o bloco diz só como a regra é avaliada e o que acontece. O que o processo faz depois (lista de espera,
  reenvio, aviso) fica na HF ou no UC.
- **Fonte** obrigatória, em `sources` (`sa-elm/elm-arquivo.md`). Sem fonte, a
  condição não entra: vai ao Em aberto. A exceção também vem da fonte; a que a fonte não diz vai ao Em aberto.
- **Nomes técnicos:** só com a linha REG com dados técnicos = `sim` na seção Especificação do `.sabia/sabia.md`,
  entre parênteses no próprio item, na forma original (`(TB_TURMA.QT_VAGAS)`). Com `não`, só o rótulo que o
  usuário vê.
- **Mensagem:** pelo id da MSG, no que acontece; o texto mora na MSG.
- **Referência:** o id, na condição em que se aplica, só para baixo: REG, MSG e GL, nunca a HF, a EL ou a ET que
  usam a regra.
- Bloco sem conteúdo sai.

## Checklist

- [ ] Fonte em `sources`.
- [ ] Quando se aplica e, se houver confusão possível, quando não se aplica.
- [ ] Um assunto inteiro, com cada condição numerada e o que acontece nela.
- [ ] Condição na forma positiva; nada do passo seguinte do processo.
- [ ] Sem termo vago (superlativo, subjetivo, "etc.", "se possível", "quando for o caso").

## Validação formal

Conferência mecânica, feita por você a cada edição e antes da aprovação.
Não é leitura por cima: monte a tabela pedida, linha por linha do arquivo, e só então responda cada item. Mostre o
resultado na sessão (`item · ok | falha · linha`). Falha de forma, corrija e confira de novo. Falha que pede conteúdo
(fluxo que falta, desvio sem gatilho, referência a algo que não existe) não se resolve inventando: vai ao Em aberto,
com a recomendação, e o arquivo não segue para a aprovação com ela escondida.

Monte primeiro a tabela da regra: `R<n> · linha · condição · resultado · valores e nomes citados · referências`.

- [ ] **Números:** `R1` em diante, sem repetição; na alteração, nenhum número mudou de condição.
- [ ] **Rótulo do bloco:** uma das seis categorias (Validação, Cálculo, Permissão, Status, Abrangência, Temporal),
  escrita igual.
- [ ] **Uma leitura só:** "e" e "ou" na mesma condição só com o agrupamento dito.
- [ ] **Resultado:** toda condição tem o que acontece.
- [ ] **Tabelas:** todas as linhas com o mesmo número de colunas e nenhuma célula vazia. Status: todo status de "para"
  existe como status do artefato, e nenhum status fica sem transição de entrada ou de saída sem estar dito que é
  inicial ou final. Permissão e Abrangência: todo perfil e toda operação preenchidos.
- [ ] **Cálculo:** toda variável da fórmula é definida, com unidade; o exemplo numérico fecha com a fórmula.
- [ ] **Valores:** todo limite, prazo e quantidade com o número e a unidade; nenhum "N", "X" ou valor a definir.
- [ ] **Completa:** as condições cobrem os casos sem buraco nem sobreposição (limites inclusivos ou exclusivos
  ditos: "até 40" e "acima de 40", nunca dois casos com o 40).
- [ ] **Nomes técnicos:** só entre parênteses e só com REG com dados técnicos = `sim`; o mesmo campo escrito igual
  em todo o texto.
- [ ] **Referências:** toda REG, MSG e GL citada existe no projeto (`npx sabia requisitos situacao`)
  ou no ELM, com o título igual quando ele é citado; a regra não cita a si mesma.
- [ ] **Fonte:** cada id de `sources` existe (D-nn na tabela Decisões do documento do item, ATA, requisito).
