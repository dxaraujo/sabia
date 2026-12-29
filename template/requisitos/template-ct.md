---
{"resumo": "Formato do CT.csv da fatia: uma linha por cenário aceito na verificação, ligada pela coluna ct ao @CT-nnn do .feature, que é a mesma marca da spec e do teste automatizado."}
---
# `CT.csv` — casos de teste da fatia

Escrito só pela `sa-verificar.verificar`, na rápida e no completo (a trivial não tem: a evidência fica no MR). Uma linha
por cenário ✅ aceito na verificação; o rejeitado, o de ambiente e o de possível alteração não entram. A coluna `ct` é a tag
`@CT-nnn` do cenário no `.feature` da fatia, que é também o critério da spec e a marca do teste automatizado. Serve à leitura do
revisor e à conferência "CT sem teste" da `sa-status`. O que o cenário diz (os passos e o esperado) não se repete aqui: está no `.feature`.

## Arquivo

- `<planejamento>/fatias/<id>-<slug>/CT.csv`, na branch do item.
- UTF-8 sem BOM, quebras de linha **LF**, separador `;`. Campo com `;`, aspas ou quebra de linha vai entre aspas duplas, com as aspas
  de dentro dobradas (`""`).
- Linha 1 = o cabeçalho; depois, uma linha por cenário aceito, na ordem do CT-nnn.
- Cada verificação reescreve o arquivo inteiro.

## Colunas (nesta ordem)

| Coluna | Valor |
|---|---|
| `ct` | `CT-nnn`, a tag do cenário no `.feature` |
| `cenario` | o título do cenário, como no `.feature` |
| `requisito` | de onde o cenário veio e o que ele confere, pelas tags: `HF-<id> <h.n>` · `REG-<id>`, juntos por ` · `; sem tag de requisito, vazio |
| `resultado` | `aceito` |
| `obtido` | o resumo do que se viu, com os valores, sem dado real |
| `massa` | os dados fictícios usados (perfil, identificadores, datas, valores); sem dado, vazio |
| `mr` | o MR (`!<n>`), ou vazio antes de ele existir |
| `responsavel` | o `usuario` do `.sabia/local/perfil.json` da sessão que lançou a verificação (quem desenvolve o item) |
| `data` | o dia da verificação, AAAA-MM-DD |

## Checklist

- [ ] Uma linha por cenário ✅; nenhum cenário aceito fora do CSV, nenhum `ct` sem cenário no `.feature`.
- [ ] O `obtido` com os valores, e igual ao "Então" do cenário.
- [ ] Só dado fictício.

## Exemplo

```
ct;cenario;requisito;resultado;obtido;massa;mr;responsavel;data
CT-001;Bloquear após a terceira tentativa;HF-117 1.3 · REG-118;aceito;3ª tentativa devolveu 423 e situacao = BLOQUEADA;conta fictícia 000123, senha errada 'x';;joao.lima;2026-11-07
CT-002;Desbloquear pelo e-mail;HF-117 1.4;aceito;"situacao = ATIVA e a mensagem ""Conta desbloqueada""";conta fictícia 000123;!42;joao.lima;2026-11-07
```
