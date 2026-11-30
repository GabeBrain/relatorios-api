# Sudeste — memória na comunicação com o worker

30/11/2026 · Codex/Lucas · Base `18d0742f` · Relato de Lucas: geração Sudeste, 152 municípios, falha `Failed to execute 'postMessage' on 'Worker': Data cannot be cloned, out of memory.`

## Causa no fluxo anterior

A página coletava todas as fontes municipais e históricos em memória. Em seguida, `runWorker` enviava o objeto completo em um único `postMessage`. O navegador precisava clonar esse grafo para o worker; o retorno também carregava fontes brutas e cada exportação abria outro worker com nova cópia. A falha mostrada ocorre antes de o cálculo terminar, na preparação dessa mensagem.

Não houve medição do heap da sessão autenticada de Lucas nem reprodução da alocação exata que esgotou a memória. A passagem integral das fontes estava presente no código e foi eliminada do caminho de produção; os testes abaixo verificam isso de forma determinística.

## Fluxo corrigido

- Uma sessão de worker por geração recebe somente seleção, catálogo autorizado, token e horário inicial. A própria sessão coleta e calcula. Endpoints, cidades, paginação, cadência, retentativas, recuperação de VGV e fórmulas permanecem iguais.
- O worker conserva o relatório completo e retorna slides/tabelas/mapas e metadados das fontes. Na prévia, `sourceStorage: worker` identifica que `sources[].rows` vazio é transporte de metadados, não ausência de mercado. Essa prévia não deve ser usada para recalcular/exportar o diagnóstico bruto.
- JSON/CSV são produzidos pelo mesmo worker a partir do relatório completo e retornam como `Blob`; não reenviam históricos a outro worker nem copiam todo o texto para a página antes do download.
- PPTX continua editável e solicita o diagnóstico completo à sessão para a auditoria incorporada. O conteúdo quantitativo e as fontes do arquivo não vêm dos arrays vazios da prévia.
- Trocar configuração/token, iniciar outra geração ou sair da página libera a sessão anterior. Cancelar a geração termina seu worker; pedidos tardios são descartados. Cancelar um download descarta a resposta correspondente e permite reutilizar a geração para nova exportação.
- O token é usado nas consultas da sessão e removido da mensagem após a coleta, inclusive em erro; não integra a prévia ou os arquivos exportados. Nenhum armazenamento persistente ou cache de API foi acrescentado.
- O JSON ganha `processingVersion: 2026-11-30-worker-session-v1`, sem mudar o schema anterior, para identificar a versão desta correção.

Reutilizados `ReportLoading`/`ReportGenerationPanel`, `BrainLoadingState`, controles e ações de exportação existentes. Progresso/tempo/cancelamento e estados vazio/erro continuam no mesmo fluxo visual. Decisão de ciclo de vida registrada em `docs/architecture/FRONTEND_DECISIONS.md`.

## Verificação

- **231 testes / 16 arquivos** dos Modelos 02/03 aprovados, incluindo sete testes novos: mensagem sem fontes, reutilização da sessão nos exports, liberação, cancelamento, erro, prévia sem históricos e transporte de 760 fontes/152 municípios. O caso de 152 usa cálculo substituído para isolar o contrato de transporte; não é ensaio autenticado do mercado inteiro.
- Build de produção com typecheck e lint dirigido aprovados.
- **Página real / Edge / Sudeste:** ensaio com quatro capitais, 20 fontes, uma fonte detalhada de São Paulo com 180 empreendimentos, cerca de 24.840 registros históricos e 11,5 MB adicionais de campo não utilizado. A API foi interceptada. O `postMessage` da página foi instrumentado para lançar o erro de clonagem caso recebesse `sources` ou `report`; geração e downloads JSON/CSV concluíram com a instrumentação ativa. JSON manteve os 180 registros e seus agregados; CSV manteve as localizações. Mensagens reais da página: apenas `generate`, `session-json`, `session-csv`.
- Vazio em celular e falha de autenticação com ação de nova tentativa aprovados, sem overflow/exceções. Painel Brain com resposta deliberadamente lenta inspecionado. Cancelamento durante 429 e os quatro cenários de recuperação de VGV anteriores passaram novamente com a coleta dentro do worker.
- **PPTX Sudeste:** ensaio sintético de 48 páginas passou; JSON/CSV/PPTX baixados pela página. Auditoria incorporada ao PPTX tem as mesmas fontes/observações do JSON baixado, com registros detalhados presentes. Não se abriu o arquivo novamente no PowerPoint nesta sessão; a validação foi estrutural do OOXML e do conteúdo exportado.

Evidências ignoradas: `.local-inputs/relatorios-lucas/modelo-02/memory-browser-2026-11-30/` e `memory-export-2026-11-30/`; teste de recuperação em `recovery-browser-2026-11-27/` repetido nesta sessão.

**Limite:** nenhuma geração autenticada do Sudeste/152 municípios foi executada nesta sessão por ausência de credencial pessoal de script. Após publicação, gerar novamente no ambiente de Lucas e conferir o marcador de processamento no JSON. A correção reduz cópias grandes, mas não representa garantia de memória ilimitada do navegador. Nenhuma cidade foi retirada; a proposta de coorte permanece uma análise separada.

**Git:** sessão abriu com origin atualizado, main limpa e um commit local da proposta de cidades (`18d0742f`). A correção de memória é um commit separado. Sem push/deploy ou escrita Monday nesta entrega.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain 381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`.
