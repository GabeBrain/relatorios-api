# Modelo 01 — abrangência das correções e processamento em segundo plano

**Implementação:** `b3d2660e`. Tipos, build de produção e lint dirigido aprovados; bundle final contém o worker e a captura sem espera pós-decode por frame.

Lucas confirmou em 10/12/2026 que as correções atuais e anteriores do Modelo 01 devem atingir os nove relatórios, Luxo e MCMV, em todos os recortes. Não há exceção por São Paulo. Base da sessão: `59c9ace0`, main limpa e origin 0/0 após fetch (único remote).

## Abrangência

- O índice de histórico, progresso real, histórico de vendas pelo detalhado e renderizadores/exportadores são comuns aos nove presets. Os cinco gráficos por faixa, onde existem no material de referência, usam o mesmo layout corrigido. Os relatórios MCMV continuam sem páginas de faixas de ticket, ausentes de sua referência.
- O ticket vendido agora é comum: VGV vendido municipal, corrigido pelo INCC-DI do fechamento, dividido pelas unidades líquidas vendidas detalhadas. Luxo considera Alto + Luxo; MCMV considera Econômico. Numerador/denominador, ausências e resultado ficam em `ticketAudit`. Antes desta confirmação, a implementação de 10/12 preservava ticket da oferta no MCMV; essa exceção foi removida. R$/m² mantém seu indicador de oferta.
- Fórmula alterada a pedido da analista e confirmada por Lucas, apesar da interpretação anterior baseada no preço da oferta. A extensão entre os segmentos foi solicitada por Lucas. Sem homologação numérica presumida.
- “Estudos Geobrain” usa a largura real disponível; os três itens ficam nos mesmos níveis nos quatro cartões. “Produtos e posicionamento” cabe em uma linha com Tahoma 20; todos os demais itens também. O SVG comum atende prévia e PPTX editável.

## Segundo plano

Foram identificadas duas dependências da aba: yields encadeados por `setTimeout(0)` e `html-to-image@1.11.13` aguardando `requestAnimationFrame` após decodificar imagens. Esse último bloqueio foi reproduzido na exportação real de PDF com frames suspensos.

`background-task` usa MessageChannel para ceder o event loop e um worker compartilhado para esperas positivas na janela. Dentro de workers de relatório, mantém timers nativos. Preserva pacing, Retry-After, duração e cancelamento; não altera quotas, fontes nem valores. Só IDs e durações chegam ao worker de timers.

Um plugin Vite corrige a espera pós-decode no utilitário ESM da biblioteca para todos os consumidores, inclusive clones de canvas. A biblioteca é excluída do prebundle para aplicar o mesmo código em desenvolvimento e produção. Não há monkey patch de APIs globais nem edição de node_modules. Se a implementação da dependência mudar, o build exige revisão explícita em vez de deixar a correção desaparecer.

Os caminhos de coleta e exportação dos Modelos 01/02/03, SP, Fortaleza, Maceió e Panorama reutilizam o agendador onde necessário. O relógio Brain sincroniza ao retornar à aba. O watchdog de cálculo do Modelo 01 só observa silêncio enquanto visível; ocultar suspende a observação e retornar inicia nova janela de 120 segundos. Progresso real continua reiniciando o prazo. ReportLoading/ReportGenerationPanel e BrainLoadingState permanecem os padrões de feedback.

## Evidências e limites

- Regressão dos nove presets força divergência entre unidades municipais e detalhadas: ticket e histórico usam a mesma venda; onde há faixas, a soma coincide. Teste MCMV também força preço da oferta diferente para impedir regressão para a fórmula antiga.
- Testes de agendamento cobrem janela sem timers, durações de 500/60.000 ms, cancelamento isolado, resposta tardia, falha do worker e nova tentativa. Teste de sessão cobre dez minutos ocultos sem encerramento e retomada do watchdog.
- `node scripts/diagnostics/report-background.mjs`: Edge headless, sem API autenticada ou acesso externo; visibilidade oculta injetada, timers da janela bloqueados na prova do agendador e frames suspensos durante exportação. Cem yields, esperas positivas, quatro requisições da fila real com intervalos de aproximadamente 500 ms, PPTX editável e PDF de uma página concluídos, sem erros de página. Esse ensaio bloqueava no PDF antes da correção da biblioteca.
- Prévia e renderização no PowerPoint local conferidas: 16 textos, nenhum corte, todos em uma linha; corpos Tahoma 20 e espaçamento vertical de 82 px, inclusive Desenvolvimento. Artefatos ignorados em `.local-inputs/report-background-2026-12-10/`.
- Suíte ampla: 521 testes aprovados, 2 ignorados e 2 falhas em `free-scopes-selection.test.tsx`. As mesmas duas falhas foram reproduzidas em cópia intacta de `59c9ace0`, antes desta entrega; evidência `baseline-tests.json` no diretório acima. Não foram alterados os fluxos de seleção FIERGS nesta entrega.

Não foi observada a aba real do Opera GX nem a geração autenticada implantada. O Edge headless mantém suas abas nativamente visíveis; o ensaio descrito é uma simulação explícita de suspensão de timers/frames. Uma aba descartada/congelada pelo navegador ou um computador em suspensão não pode ser mantido executando por código cliente. Conferir coleta e PPTX/PDF após publicação, alternando abas durante uma geração nova. Não reutilizar o worker de uma sessão antiga.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`. Sem escrita no Monday.
