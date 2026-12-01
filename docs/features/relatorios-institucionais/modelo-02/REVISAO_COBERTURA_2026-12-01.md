# Revisão de cobertura — 01/12/2026

A contagem de parciais agora considera valores numéricos de preço ausentes, gráficos somente percentuais quando há evidência de lacuna, fontes/exclusões incompletas e mapas sem coordenadas/empreendimentos excluídos. Percentual indefinido isolado (ex.: base zero) é contado separadamente no diagnóstico, sem presumir perda de dados.

`coverageAudit` contém cobertura, número de valores ausentes, comparações indefinidas e avisos classificados como `data-gap`, `divergence` ou `methodology`. Divergência sozinha não bloqueia quadro detalhado. Exclusão real continua parcial mesmo com todas as células preenchidas.

O coletor e os calendários não foram alterados. As 84 consultas vazias do Sul continuam evidência de ausência naquelas consultas, sem comprovar zero nem outro calendário. Não há preenchimento por trimestre anterior nem exclusão de municípios nesta revisão.

Os avisos acumulados no calculador são limpos pelo consumidor regional após cada slide. Fotografias em cache reapresentam suas ressalvas; falha anterior não deve contaminar ranking de lançamentos posterior. A extensão `clearNotices` é aditiva e não muda os cálculos do Modelo 03.

Validação local: testes dos cinco recortes, regressão 01/02/03 e build. Nenhuma nova geração autenticada. Testes/exportações usam fixtures e não substituem homologação dos dados reais.
