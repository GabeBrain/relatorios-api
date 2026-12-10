# Modelo 01 — cálculo parado após 11/27 — 10/12/2026

**Implementação:** `34304213`.

**Atualização posterior — `b3d2660e`:** watchdog observa apenas a aba visível; ocultar interrompe a observação e retornar inicia novo prazo de 120 segundos. Teste cobre dez minutos ocultos sem encerramento indevido. Índice histórico e progresso seguem comuns aos nove relatórios. [Infraestrutura compartilhada, exportações e limites](SEGUNDO_PLANO_2026-12-10.md).

Lucas relatou Luxo São Paulo parado em 11/27, com a legenda Histórico de unidades lançadas, inclusive por 120 minutos. Base `46457026`, main limpa/origin 0/0 após fetch; único remote origin. Sem acesso à geração real travada ou leitura de credenciais.

## Causa reproduzível e correção

O progresso era emitido depois de concluir cada slide. A legenda mostrava a última página concluída (histórico de unidades lançadas), enquanto a seguinte calculava lançamentos por faixa de preço. `flowHistory` serializava recursivamente todos os campos/históricos de cada empreendimento e relia o histórico inteiro para cada um dos 24 meses da janela, inclusive empreendimentos sem ID repetido.

`createFlowHistory` mantém índice por mês e primeira existência das tipologias, uma vez por fonte dentro da geração. Conserva referências às linhas originais; só calcula identidade completa quando encontra ID repetido, com cache local à geração. Conflitos continuam excluindo o empreendimento, duplicatas idênticas não somam e falta de fotografia/tipologia continua explícita. Fluxos, padrões, preços e conciliação municipal preservados.

O progresso identifica o quadro antes do cálculo e informa cidade/mês ao concluir uma fotografia de fluxo, sem incrementar páginas por tempo. O cliente encerra o worker após 120 segundos sem progresso durante cálculos e exibe erro/nova tentativa. O prazo não se aplica à coleta/429; cancelar continua terminando o worker imediatamente.

## Evidências

Comparação Vitest com código anterior preservado localmente: 300 empreendimentos, 40.500 linhas históricas, 24 meses e 15 campos adicionais sintéticos por linha. Antes: **28.611 ms**; indexado: **36,48 ms** (aproximadamente 784 vezes mais rápido nesse trecho). Igualdade profunda de linhas e advertências dos 24 resultados. Isso não mede a duração total nem reproduz os 120 minutos da sessão real.

Artefatos ignorados: `.local-inputs/modelo01-performance-2026-12-10/` (implementação anterior e roteiro). Testes permanentes cobrem leitura única do histórico, ausência de serialização de campos não usados para IDs únicos, duplicidade/conflito, primeira existência de tipologia, fotografia incompleta, prazo reiniciado por avanço real, coleta sem esse prazo, sucesso e nova geração após interrupção. **72 testes em seis arquivos, lint dirigido, tipos e build aprovados.**

Edge headless: seis cenários com fontes sintéticas deliberadamente lentas (sucesso desktop claro, vazio celular escuro, sem token, falha de catálogo, 401 e 429 cancelável), sem erros de página. Sucesso concluiu 27 posições/27 páginas sem fontes pendentes; JSON/CSV/PPTX exportados e inspecionados pelo roteiro. Capturas e resultados em `.local-inputs/relatorios-lucas/modelo-01/performance-2026-12-10/`. Prazo de cálculo testado com relógio simulado em testes de sessão; sem esperar dois minutos reais no navegador.

## Limites e próxima conferência

Reutilizados worker e `ReportLoading`/`ReportGenerationPanel`/BrainLoadingState existentes. Sem coleta autenticada, observação da versão implantada ou homologação numérica. Após publicar com autorização, cancelar a geração antiga, atualizar a página e regerar a competência afetada. Confirmar avanço das faixas e conclusão das 27 posições. Código novo não altera worker já aberto.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`. Sem escrita no Monday.
