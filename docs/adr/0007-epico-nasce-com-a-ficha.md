# 7. O épico nasce com a ficha

**Contexto.** O cadastro do épico gravava só a linha do backlog. O pedido se perdia, e a ficha só aparecia com o pitch.

**Decisão.** A ficha nasce no cadastro, com `id`, `titulo` e `pedido`. Quem pediu e a data ficam só no backlog. O pitch parte do pedido e não o reescreve. O schema mantém
`pedido` opcional, porque o épico antigo não o tem, e ninguém o inventa: a conferência só avisa.

**Custo.** O sabia-app lê os mesmos arquivos: nomes e limites mudam nos dois ou em nenhum.
