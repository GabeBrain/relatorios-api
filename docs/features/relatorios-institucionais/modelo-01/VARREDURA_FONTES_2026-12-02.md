# Modelo 01 — varredura de fontes — 02/12/2026

Lucas/Codex. Base `f6e4db03`, `main`, origin único, fetch atualizado, 0 atrás/0 à frente e árvore limpa na abertura. Pedido: revisar o relatório e corrigir slides sem fonte.

## Achados e correções

| Caminho | Falha reproduzida | Correção e limite |
|---|---|---|
| Faixas 14/15/19/20 | `snapshot` de estoque rejeitava tipologias com fluxo válido e estoque ausente | Leitura independente de fluxos históricos, sem sintetizar estoque; preço contribuinte continua necessário |
| Faixas de lançamentos/vendas | Série municipal incompleta bloqueava antecipadamente fluxo detalhado explícito | Usa calendário da fonte detalhada quando municipal falha e registra divergência/ausência municipal; capacidade derivada ainda exige conciliação |
| Preços históricos Alto/Luxo | Reconhecia família com grafia normalizada, mas comparava padrão bruto de forma literal | Mesma normalização de acentos, caixa e espaços, sem juntar Alto com Luxo nos quadros separados |

Antes das correções, três regressões falharam reproduzindo esses bloqueios. Um cenário adicional de propagação de ressalvas já passava, e foi mantido como proteção. A nova leitura conserva guardas de ID/data, projetos futuros, competência, fotografia incompleta, duplicatas idênticas/conflitantes, sinal de vendas e ausência de preço/fluxo. Mantida a privacidade dos JSON/CSV.

## Verificação e limites

- Regressões percorrem os nove produtos, referências aplicáveis, séries, faixas, preços, ranking, dados assinados e exportação. Suítes/resultado final registrados no documento vivo da entrega.
- Edge headless, roteiro existente `scripts/diagnostics/modelo01-visual.mjs --out sweep-2026-12-02 --report luxo-sp`: seis cenários aprovados (sucesso, vazio, sem token, erro de catálogo, 401 e 429/cancelamento), com resposta lenta, identidade Brain, navegação/ampliação, ausência de overflow/exceções e downloads JSON/CSV/PPTX. No sucesso sintético: 30 posições/30 páginas, zero aguardando fonte. Artefatos locais ignorados em `.local-inputs/relatorios-lucas/modelo-01/sweep-2026-12-02/`.
- Padrões reutilizados: `ReportSlideControls`, `ReportLoading`/`ReportGenerationPanel`, worker e exportadores existentes; não houve novo fluxo de interface.
- Não houve coleta imobiliária autenticada, novo diagnóstico real, homologação numérica ou observação de deploy nesta sessão. O diagnóstico histórico agregado não contém registros individuais para reproduzir as lacunas reais. Nova geração deve conter `processingVersion: 2026-12-02-flow-history-v1`.
- Nenhuma ausência real de campo foi transformada em zero; não foram aplicadas exclusões municipais ou regras novas do Modelo 02 ao Modelo 01.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`. Sem escrita Monday ou push nesta entrega.
