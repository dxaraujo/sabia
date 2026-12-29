---
{"resumo": "O .feature da fatia e do bug: Gherkin em português, uma Funcionalidade com a tag do item e um Cenário (ou Esquema do Cenário com Exemplos) por CT-nnn, com a tag @CT-nnn, os passos completos e o Então verificável com valores."}
---
# Cenários — `<planejamento>/fatias/<id>-<slug>/<id>-<slug>.feature`

Os cenários da fatia e do bug, em Gherkin. Nascem no refinamento (`sa-refinar.detalhar`, passo `cenarios`) e ficam direto na branch
base, como a ficha, que só diz o nome do arquivo (`"cenarios": "<id>-<slug>.feature"`). A spec, o teste automatizado, o `CT.csv` e as
provas citam o `CT-nnn` de cada cenário.

```gherkin
# language: pt
@<id>
Funcionalidade: <o título da ficha>
  <em uma ou duas linhas, o que a fatia entrega e para quem; opcional>

  @CT-001 @HF-<id>:<h.n>
  Cenário: <o caso, no título>
    Dado <o estado antes, com valores>
    E <outra pré-condição>
    Quando <uma ação, dita pelo que faz e não pelo clique>
    Então <o efeito verificável: valor gravado, resposta, mensagem, contagem>

  @CT-002 @REG-<id>
  Esquema do Cenário: <o caso que vale para vários dados>
    Dado <o estado, com "<coluna>">
    Quando <a ação>
    Então <o efeito, com "<outra coluna>">

    Exemplos:
      | coluna | outra coluna |
      | <valor> | <valor>     |
```

- **`# language: pt`** na primeira linha. As palavras: Funcionalidade, Cenário, Esquema do Cenário, Exemplos, Dado, Quando, Então,
  E, Mas.
- **Uma Funcionalidade por arquivo**, com a tag do item (`@<id>`) e o título da ficha.
- **Um cenário, um `@CT-nnn`**, com três dígitos, em ordem, sem buraco; não se renumera: cenário novo continua a série. O mesmo
  `CT-nnn` é a linha do `CT.csv`, o critério da spec e a marca do teste automatizado.
- **De onde veio:** o cenário tirado de um critério da história leva `@HF-<id>:<h.n>` (`@HF-emprestimo-04:1.2`); o do UC,
  `@UC-<id>:<FA01>`; a regra que ele confere, `@REG-<id>`. Os passos vêm inteiros, mesmo quando já estão na história: a HF é a forma
  do requisito, e o `.feature`, a da fatia.
- **Passos completos, com valores:** o "Então" é verificável e diz o valor (texto, mensagem, contagem). Um **Quando** por cenário;
  até 7 passos; declarativo, o quê e não o clique a clique.
- **Vários dados para o mesmo comportamento:** `Esquema do Cenário` com `Exemplos`, uma linha por caso, e não um cenário por valor.
- Só dado fictício. Nenhum caminho de arquivo, classe ou SQL.
- Mudar um cenário tira a aprovação da ficha, como mudar as Regras.
- A automação é do projeto: rodar o `.feature` (Cucumber, Behave, playwright-bdd…) é decisão dele, pelo toolkit da tecnologia.

## Checklist

- [ ] `# language: pt`, a tag do item e o título da ficha.
- [ ] Todo cenário com `@CT-nnn`, sem repetir; o que veio da história com `@HF-<id>:<h.n>`.
- [ ] Todo "Então" verificável, com valores; um Quando por cenário.
- [ ] Cobertura: caminho feliz, o que não deve ser aceito, repetição, erro em um item; todo FA e todo FE da história que a fatia leva.
