# Modelos 01, 02 e 03 — acabamento visual de 04/12/2026

Pedido de Lucas: aplicar suavização nos três modelos, usar a identidade Brain do SP institucional, Tahoma em todos os textos, corrigir sobreposições e valores sobre linhas, manter divisórias em 48 pt e liberar o Modelo 01 no menu. Referências: SP, Maceió e revisão do Modelo 03 de 03/12. Autor: Lucas com Codex. Base `05d806e9`, `main`, origin único atualizado, árvore limpa e 0/0 na abertura.

## Implementação

- `shared/report-visuals.ts` centraliza Tahoma, a marca branca/amarela com assinatura Inteligência Estratégica e a curva monotônica já adotada pelo Modelo 03. O PNG existente `modelo-01/assets/brand-mark.png` é a identidade conferida na revisão de 03/12; não foi criada outra logo. As artes institucionais existentes continuam como imagens substituíveis.
- Modelos 01/02 passam a usar a curva na prévia; o 03 reutiliza a mesma função sem mudar a interpolação aprovada. Lacunas interrompem cada série de maneira independente, sem transformar ausência em zero. Pontos observados e valores negativos permanecem.
- Nas faixas do Modelo 01, a prévia e o PPTX usam o mesmo caminho vetorial monotônico, marcadores e textos editáveis, pelo conversor DrawingML já utilizado pelo Modelo 03. A spline nativa do Office foi descartada após ensaio real mostrar extrapolação e trechos cortados entre observações. Esses quadros são editados por formas/textos no PowerPoint; colunas e rankings continuam como gráficos com planilha embutida. Não há gráfico invisível duplicado.
- Rótulos de linhas dos Modelos 01/03 ficam acima dos respectivos pontos e se deslocam para cima quando próximos ou iguais. O gráfico reserva espaço para os rótulos, sem ocultar valores coincidentes. As cores claras não reduzem o contraste dos números do Modelo 01.
- Prévia, medição de quebras, tabelas, eixos, legendas, valores e tema do PPTX usam Tahoma. O pós-processamento dos gráficos também corrige a fonte padrão que o gerador ainda emitia em partes do XML.
- Divisórias dos três modelos usam 64 px na área 1280 × 720, equivalentes a **48 pt no PPTX**. Quebra medida, espaço para competência e título, preservando o mapa regional no Modelo 02. No 01, título e subtítulo analíticos têm áreas separadas.
- Marca comum aplicada às capas/encerramento editáveis do 02 e aos rodapés de dados do 01/02; o 03 já utilizava o mesmo PNG. Dimensões preservam a proporção da marca.
- Menu: `Relatórios Automatizados → Modelo 01 — Luxo e MCMV`, apontando para a rota existente. Comportamento móvel recolhido preservado. Não muda o acesso dos Modelos 02/03.

## Evidências e limites

- Regressão integrada dos três modelos, utilitários visuais e menu: 359 testes em 27 arquivos. Reexecuções dirigidas cobrem as alterações finais das divisórias, dos rótulos e da exportação vetorial.
- Typecheck, lint dos arquivos alterados, build de produção e `git diff --check` aprovados. Avisos existentes de tamanho de chunks/Browserslist preservados, sem alterar dependências.
- `scripts/diagnostics/models-visual-review.mjs --all`: 615 páginas sintéticas — nove produtos do Modelo 01 (245), cinco regiões do Modelo 02 (253), Curitiba trimestral no 03 (88) e cenário adicional de faixas com negativos, cruzamentos, pontos iguais e lacuna (29). Confere limites dos textos, fonte efetiva, colisões de rótulos, divisórias em 48 pt e XML exportado. Quatro PPTX (194 páginas) gerados e renderizados no PowerPoint. Capturas desktop e celular; rede externa bloqueada.
- `scripts/diagnostics/modelo01-visual.mjs --out polish-2026-12-04 --report luxo-sp --quick`: página real e menu, seis estados (sucesso, vazio, sem token, erro de catálogo, 401, 429/cancelamento), identidade Brain com resposta lenta, navegação/ampliação e downloads JSON/CSV/PPTX. Sem exceções de navegador. Dados interceptados/sintéticos.
- Evidências locais ignoradas: `.local-inputs/relatorios-lucas/models-visual-2026-12-04/` e `.local-inputs/relatorios-lucas/modelo-01/polish-2026-12-04/`. PowerPoint instalado usado para renderizar os arquivos, inclusive o cenário de cruzamentos.
- Padrões reutilizados: `ReportSlideControls`, `ReportLoading`/`ReportGenerationPanel`, `BrainLoadingState`, renderizadores SVG existentes e `shared/native-pptx.ts`. Nenhuma mudança de coleta, cálculo, classificação ou configuração geográfica.
- Estas evidências verificam apresentação/exportação, não homologação numérica da API, cobertura de novos dados ou deploy. Conferência com login e aceite visual/metodológico dos analistas continuam necessários. Publicação depende da autorização de Lucas; sem escrita Monday.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`.
