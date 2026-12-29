# 6. O commit que falha não desfaz a alteração

**Contexto.** O painel desfazia os arquivos quando o commit falhava (um hook, uma assinatura), e a pessoa perdia o que tinha acabado de decidir.

**Decisão.** Os arquivos ficam alterados, e a página diz quais são, qual foi o erro e o que fazer. A recusa por regra é outra coisa: nela os arquivos ficam como
estavam.

**Custo.** A cópia fica com alteração pendente até a pessoa resolver.
