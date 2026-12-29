# 4. Pastas por assunto, numa ordem travada por teste

**Contexto.** Na 3.9.2 eram 69 arquivos no CLI, quase todos na mesma pasta; o maior tinha 2.497 linhas, e a ligação entre eles não se via.

**Decisão.** Uma pasta por assunto, em ordem: cada uma só importa dela mesma e das anteriores. Um teste prova a ordem, a falta de ciclos e que todo `export` é usado.
Nada de camadas genéricas, contêiner de dependências nem interface com um uso só.

**Custo.** São mais arquivos para percorrer. A pasta nova exige escolher o lugar dela na ordem.
