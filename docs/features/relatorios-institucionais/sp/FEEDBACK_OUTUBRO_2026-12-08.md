# SP institucional outubro/2026 — diagnóstico do feedback

## Atualização da entrega — 08/12/2026

Lucas autorizou aplicar o novo cálculo e publicar na main para conferir a média.
As observações abaixo documentam o arquivo recebido e o diagnóstico inicial.
Agora as novas gerações usam a razão das contribuições por quantidade/área para
os preços detalhados. Snapshot INCC reconferido no XLSX oficial com data/hash
atuais; atualização automática implementada para meses ausentes, com função
`incc-di` preparada para publicação no Lovable Cloud. [Contrato vigente](DECISOES.md)
e [texto de publicação](PUBLICACAO_INCC_DI_2026-12-08.md).

Tipos, lint, build, contrato contra a fonte pública e componentes reais no Edge
local verificados. Suíte final: **434/434 testes em 49 arquivos**, incluindo SP
completo e contratos/regressões FIERGS. Browser: média bate com conta independente da amostra,
carregamento Brain deliberadamente lento, sucesso, erro recuperável e cancelamento;
nenhuma coleta imobiliária autenticada. Evidências locais em
`.local-inputs/sp-audit-2026-12-08/{incc-live-check,browser-result}.json`.
R$ 15.959 e demais valores da gestora ainda dependem de nova geração real.
Publicação da função no backend não foi observada; push não comprova implantação.

## Diagnóstico inicial do arquivo recebido

08/12/2026 · Lucas com Codex · base `5d6cd205`. Arquivo recebido:
`sp-institucional-2026-10-conferencia-editavel.pptx`, gerado em
`2026-12-08T14:14:02.056Z`. Anotações e auditoria embutida lidas; nenhuma consulta
imobiliária nova. Fonte bruta/auditoria local em `.local-inputs/sp-audit-2026-12-08/`.

## INCC-DI — causa confirmada e correção local

O SP importava um snapshot próprio com 69 meses, até setembro/2026. O relatório
usa outubro/2026 como base; `buildSpMonetarySeries` bloqueia explicitamente base
ausente. Isto explica os bloqueios de 26–30 e 40–44, não as divergências de preços.

A fonte não estava indisponível: a [tabela oficial SindusconPR/FGV](https://sindusconpr.com.br/economia/indices-economicos/incc-di-fgv/)
consultada em 08/12 informa outubro/2026 = **1.304,539** e novembro/2026 = **1.307,004**.
O snapshot de Fortaleza já continha outubro desde a atualização registrada em
10/11; essa atualização não chegou ao arquivo separado do SP. Falha de manutenção
de fontes duplicadas, sem rotina automática de sincronização.

Acrescentados outubro/novembro ao snapshot do SP, preservando todos os índices
anteriores e a proveniência do XLSX histórico. O teste existente foi atualizado
para a cobertura de 71 meses. **Ainda não executado após esta edição:** nova rodada
de testes/build/runtime; revisão automática sem créditos bloqueou a execução elevada.
Arquivo local, sem commit/push desta correção.

A fórmula da planilha já está implementada: valor mensal nominal × índice da
base ÷ índice do mês, depois soma dos meses corrigidos. Conforme decisão de 29/10,
a base é única no fechamento selecionado. A leitura histórica da planilha havia
identificado bases diferentes para alguns quadros e índices divergentes da publicação;
não substituir a série oficial pelos números antigos da planilha sem reconferência.

## Outros achados confirmados — não confundir com INCC

- **61/62:** a consulta de preço geral retornou sete registros por competência
  com grupo vazio. O parser não consegue identificar um único agregado geral e
  registra “Preço municipal duplicado para Geral em 2026-10”. O fallback previsto
  usa média detalhada ponderada pelo estoque: ticket **792.369,9023** e m²
  **12.619,9045**; a gestora anota **731 mil** e **15.959**, respectivamente.
  É uma troca de método/fonte, não prova de que a média da tela foi reproduzida.
- **53/55/57:** o código prioriza a média ponderada do detalhado, conforme decisão
  anterior de Lucas em 03/12; os preços informados pelo endpoint municipal são
  outra fonte. Reconciliar a definição usada na tela antes de mudar o método.
- **63/64:** cartões MCMV/MAP também são calculados do detalhado, ponderados por
  unidades em oferta. Valores esperados anotados pela gestora não foram copiados
  como constantes nem usados para escolher retrospectivamente uma fórmula.
- **25:** cadastro soma **10.163** lançamentos; municipal **10.223**, diferença
  **60**. Ranking bloqueado por reconciliação. Índice de construção não resolve isso.
- **39/51:** campos de vendas mensais/quantidade de lançamento ausentes; fontes
  independentes do INCC. Ausência não pode virar zero para liberar os quadros.
- **15:** relatório conta 19/32 empreendimentos Econômico em out/2024/out/2025;
  gestora aponta 24/36. Contagem usa data de lançamento e padrão cadastral atual
  em `buildSpProjects`; correspondência com universo histórico da tela ainda aberta.
- **78:** VGV nominal da fotografia usa capacidade e oferta; vendido calculado
  por capacidade − oferta. Isso não equivale ao fluxo monetário vendido no mês;
  divergência anotada ainda não investigada por registro.

## Correções/checagens ainda pendentes

### Referências de preço e diagnóstico da próxima geração

Dashboard (`dashboard-geobrain/aggregate.ts`, `computeKpis`) e FIERGS
(`panorama-secovi-fiergs/domain/market-observations.ts`) usam a razão
`sum(qty × price) / sum(qty × private_area)` para m². Ticket usa
`sum(qty × price) / sum(qty)`. São contribuições por planta, com capacidade
histórica `qty`, tipologia Padrão e estoque positivo. FIERGS exclui Futuro.
Fortaleza (`monthly-prices.ts`, `framePrice`) usa ponderação por estoque dos
preços de m² individuais; copiar esse cálculo não reconcilia automaticamente o SP.

Lucas não dispõe do JSON detalhado. A próxima coleta já existente alimentará
`numericAudit.details.priceMethodComparison`: `dashboardContract` registra
fórmulas, numeradores, denominadores, exclusões e campos faltantes; o slide 53
também registra `dashboardBreakdowns` por dormitório (incluindo MCMV), padrão e
segmento. Os recortes MAP dos slides 55/57 permanecem separados. Sem nova consulta,
sem valores forçados e sem alterar os números exibidos antes da reconciliação.
Metadado ausente impede apresentar a comparação como completa; `coverageIssue`
permanece junto do resultado. O diagnóstico é agregado, sem históricos individuais.

**Validação local:** TypeScript e ESLint aprovados; treze verificações diretas em
Node aprovadas para razão das somas, filtros, metadados ausentes, precisão e
integração dos recortes SP (oito do cálculo e cinco dos recortes).
Suíte Vitest, nova geração real e R$ 15.959 ainda não confirmados. Atualização
automática do INCC continua pendente; acrescentar os dois meses não a implementa.

Acumulado janeiro–outubro na apresentação de destaques (9); rótulo sobre a linha
(20); espaçamento (36); título (61). Conferência da consulta geral e filtros/médias
da tela para 53/55/57/61–64; contagem MCMV (15); cobertura dos rankings/IVV
(25/39/51); fotografia/VGV (78). Não declarar o conjunto corrigido ou homologado.

Este diagnóstico não autoriza substituir critérios existentes por números fixos,
fazer coleta autenticada em lote, publicar, nem escrever no Monday. Falta uma camada
comum de manutenção do índice para impedir que snapshots de relatórios se desencontrem.

**Monday:** [Institucional SP mensal/trimestral](https://brain381753.monday.com/boards/18398638577/pulses/13149411648) — `13149411648`.
