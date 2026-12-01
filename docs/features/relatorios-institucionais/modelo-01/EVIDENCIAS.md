## 01/12/2026 — Varredura 01/02: cobertura e MCMV

- Modelo 01: 30 posições-base Luxo; MCMV com 26 páginas, omitindo explicitamente as referências 14/15/19/20 sem renumerar a referência. Removidos cortes de ticket do Luxo inadequados ao MCMV, sem inventar novos tetos. Tela Referências/JSON/README atualizados.
- Cobertura compartilhada: `coverageAudit` distingue avisos de lacuna, divergência e metodologia, valores ausentes e comparações indefinidas. Preço ausente e perda cartográfica são considerados; nota de método ou denominador zero isolado não tornam base parcial. Exclusões reais permanecem parciais.
- Modelo 02: isolamento dos avisos por slide e reapresentação de ressalvas da fotografia em cache, evitando contaminação de rankings posteriores. Regressão específica simula fotografia inválida sem contaminar ranking de lançamentos.
- Ensaio Edge de nove produtos em `.local-inputs/relatorios-lucas/modelo-01/varredura-2026-12-01/results.json`: nove exports JSON/CSV/PPTX, Luxo 30/MCMV 26, zero waitingSource nas fixtures, nenhum erro de navegador e nenhuma chamada imobiliária real. Prévia MCMV inspecionada. Não se revalidou todo o layout do Modelo 02 no navegador nesta rodada; seu motor e exportação foram cobertos nos testes de contrato.
- Build e lint dirigido aprovados. Regressão 01/02/03: 292 cenários aprovados e dois cenários Nacionais excederam 15s sob carga, com timeout RPC de worker; estes foram reexecutados isoladamente com limite proporcional de 60s. Regressão dirigida de cobertura/isolar aviso: quatro aprovados. Ver STATUS para resultado final da repetição.
- Sem nova coleta real. Não se corrigem meses ausentes por inferência de frequência, não se excluem municípios automaticamente e não se aplica tolerância percentual não aprovada. A contagem real de parciais deve ser conferida nos novos diagnósticos após publicação; não se promete zerá-la.

## 01/12/2026 — Faixas de preço e formulários trimestrais

Diagnóstico real recebido: `Desktop/Auditorias/modelo-01-luxo-sp-2026-3T-diagnostico.json`, geração UTC 2026-12-01T13:07:46.283Z. 26 disponíveis, quatro aguardando base, sete parciais (inclui os quatro aguardando). Sem competências municipais faltantes. Slides 14/15/19/20 bloqueados por fluxo detalhado ausente ou conciliação estrita; 24/25/26 têm valores preenchidos e ressalvas.

Correções: campo de mês removido de 01/02; três seletores, fechamento interno preservado. Faixas usam fluxo observado detalhado e registram diferença municipal; ausência pontual de fluxo excluída com base parcial explícita e denominador restrito. Sem fluxo válido e sem zero comprovado, quadro indisponível. Capacidade histórica da coorte recupera lançamento ausente apenas com conciliação ao total municipal do intervalo e sem exclusões de fluxo. Movimento observado zero não exige preço. Nenhum teto percentual de tolerância aprovado/aplicado.

Validação: 70 testes em cinco arquivos aprovados na regressão integrada; após o caso adicional zero-sem-preço e guarda de ausência total, quatro testes dirigidos aprovados. Tipos/lint/build aprovados. Edge 01 com replay sintético, JSON/CSV/PPTX e formulário sem mês aprovado (`faixas-sem-mes-2026-12-01`); formulário 02 inspecionado com catálogo sintético em 1440/390 px, sem overflow (`modelo-02/sem-mes-2026-12-01/formulario-*.png`). O ensaio completo02 intermediário sofreu recarregamento HMR e timeout; não é evidência de geração válida. A conferência isolada de formulário passou e a aquisição/motor02 não foi alterada.

Limite: não foi reexecutado o caso real porque o diagnóstico agregado não contém capacidade/data/preço por tipologia para reconstruir as faixas. A recuperação dos quatro slides reais não está comprovada; requer nova geração autenticada. A correção visual de referência única anterior não resolvia este contrato de dados. Dados de testes e exports nesta entrega são sintéticos.

## 01/12/2026 — Correção da referência única (vigente)

Pedido: os nove produtos do Modelo 01 seguem Luxo São Paulo 1T2026 como template, conforme planilha confirmada por Lucas. Oito originais adicionais são fontes de conteúdo, sem selecionar decks distintos.

- 45 testes em quatro arquivos do Modelo 01 aprovados. Cenários Nacionais usam limite de 15s por envolver 27 capitais; os dois primeiros testes excederam o limite genérico de 5s e passaram com o limite proporcional. TypeScript, lint dirigido e build aprovados.
- Ensaio Edge com worker de replay sintético: nove produtos, desktop/celular, claro/escuro, carregamento deliberadamente lento, navegação/modal, JSON/CSV/PPTX. Todos com 30 posições/páginas, zero waitingSource nas fixtures, template Luxo SP no diagnóstico e seleção correta. Nenhuma chamada imobiliária real (heavy=0), nenhum erro de navegador.
- A primeira execução foi descartada após HMR reiniciar um cenário enquanto os arquivos ainda eram editados; a execução final completa usa `referencia-unica-final-2026-12-01` e exige explicitamente a seleção correta em cada JSON. Não usar a pasta intermediária como evidência final.
- Nove PPTXs abertos e renderizados pelo PowerPoint: 270 páginas. Conferência de composição nas folhas e montagem comparativa dos nove produtos; nomes, estatística institucional, contato e valor de série editados e salvos em cópia pelo PowerPoint. Não há requisito de tabela nativa no template canônico, portanto o ensaio de edição não procura o antigo comparativo tabular Nacional, removido da sequência.
- Fonte original: 30 páginas renderizadas em `reference-luxo-sp`. Saída: `.local-inputs/relatorios-lucas/modelo-01/referencia-unica-final-2026-12-01/`, incluindo `results.json`, nove trios de arquivos, nove pastas `*-success-render`, montagem `comparacao-nove-produtos.jpg` e `office-check/resultado.json`.
- A reconstrução editável existente conserva a família de layout, mas não é réplica pixel a pixel: artes institucionais foram reconstruídas e o MCMV tem um painel de preço por família, enquanto Luxo apresenta Alto/Luxo. Faixas nominais comuns da referência podem concentrar MCMV na primeira faixa. Não se inventaram novos tetos.
- Limites: sem geração autenticada real, sem reconciliação com números de mercado atuais, sem observação de deploy ou aceite do analista. Loading/controles compartilhados existentes foram reutilizados; a aquisição, estados de erro/vazio e contratos 02/03 não foram alterados.

# Modelo 01 — evidências de 30/11/2026

Autor: Codex/Lucas. Base local `2ed839ab`, main; origin único (`GabeBrain/relatorios-api`), atualizado por fetch na abertura, sem atraso. O commit anterior de investigação do 02 permanece local. Nenhum push, deploy observado ou escrita no Monday nesta entrega. Novo fetch ao fechar encontrou dois commits remotos de Estimativas (`03b4db5e`, `b12fe11f`); main divergiu. Integração por merge solicitada ao usuário conforme AGENTS.md, sem execução presumida.

## Referências e autorização

Nove PPTX originais obtidos no Drive, XML/planilhas inspecionados e 256 posições renderizadas no PowerPoint. IDs, SHA256, ordem, janelas e famílias estão no manifesto e na [matriz](MATRIZ_REFERENCIAS.md). Lucas autorizou reutilizar páginas institucionais para 3T2026 e exigiu editabilidade. Textos/números/nomes/cargos/contatos reconstruídos em objetos nativos; imagens substituíveis. Outras edições exibem pendência de aprovação editorial. Sem presumir atualização de equipe ou números da empresa.

## Verificações automáticas

- Regressão integrada final: **301 testes em 28 arquivos**, modelos 01/02/03/shared/AppLayout e contratos FIERGS, todos aprovados. Os totais abaixo registram execuções intermediárias, não são adicionais a esse total.

- Regressão inicial: **280 testes em 24 arquivos** de 01/02/03/shared/AppLayout, aprovados.
- Execução suplementar: **48 testes em seis arquivos**, incluindo 16 de FIERGS/manifesto/auditoria/paridade. A contagem inclui testes 01 já presentes na regressão inicial.
- Execução final do Modelo 01: **35 testes em quatro arquivos**, incluindo casos posteriores para destaque por capital, caixa de ticket em R$ mil e gráficos nativos com zero versus ausência. Não somar as execuções como se fossem testes distintos.
- TypeScript (`npx tsc --noEmit`), lint dirigido e build de produção aprovados. Build mantém avisos existentes de chunks/importação de xlsx; não são falhas.
- Nenhuma mudança de cálculo ou interface dos modelos 02/03 nesta entrega. Consumo das funções compartilhadas e da recuperação monetária anterior permanece coberto pela regressão.

## Navegador e exportações

Página real no Edge, desktop 1440 e celular 390, temas claro/escuro, API interceptada com fixtures sintéticas e autenticação fictícia. Nove sucessos e cinco situações adicionais: catálogo indisponível, sem token, autorização negada, cancelamento durante pausa 429 e coleção vazia. Progresso deliberadamente lento observado na página; menu lateral permanece acessível. Sem chamadas pesadas nos cenários sem escopo/token. Navegação, ampliação, Insights, referências e JSON/CSV/PPTX exercitados.

A coleta completa simulada executou 495 requisições com paginação, incluindo 243 no Nacional (27 capitais/135 fontes). Guarda de `Worker.postMessage` rejeitou clonagem de fontes brutas. Todos os nove diagnósticos completos sintéticos ficaram sem posição aguardando fonte; ausência/zero/categoria desconhecida foram exercitados separadamente. Nenhum dado imobiliário real foi consultado.

|Relatório|Posições originais|Páginas físicas na fixture|
|---|---:|---:|
|Luxo SP|30|30|
|MCMV SP|28|28|
|Luxo Rio|23|23|
|MCMV Rio|22|22|
|Luxo Nacional|32|46|
|Luxo Sul|27|39|
|Luxo Nordeste|31|39|
|MCMV Sul|29|41|
|MCMV Nordeste|34|42|
|Total|256|310|

A paginação de tabelas gera continuações sem alterar a referência original. Quantidade real depende dos dados. Nove exportações finais repetidas por `--replay`, que substitui **somente a coleta** por fixture no worker, mantendo cálculo, sessão, página e exportadores reais. Esse ensaio não representa novas consultas de API. Ajuste posterior de zero no ranking reexportado em MCMV SP/Rio.

## PowerPoint observado

Nove arquivos exportados abertos e suas **310 páginas renderizadas pelo PowerPoint nativo**. Contact sheets de todos os nove revisadas, além das páginas completas de preço/ticket, faixas, tabela, equipe e ranking zero. Corrigidos ticket com rótulo longo (agora R$ mil explícito; reais integrais no CSV), proporção do logo de encerramento, rótulos das linhas por faixa e altura de ranking com poucas linhas. Rankings com variação zero mantêm categoria e `0,0%` legíveis, sem representar ausência.

Em cópias dos arquivos, o PowerPoint alterou e salvou: nome de Marcos Kahtalian, estatística 50.000, contato telefônico, primeiro valor de série de gráfico (12345) e célula de tabela nacional. Resultado do script Office: os cinco critérios verdadeiros. Originais exportados preservados.

O teste ZIP/XLSX usa PptxGenJS real: uma observação 10 permanece 10, uma ausência permanece célula sem valor e um zero observado permanece número 0. A correção fica no exportador 01. Rótulos escuros e escala explícita impedem desaparecer um ranking inteiramente zero.

## Reproduzir

Os scripts em `scripts/diagnostics/` usam arquivos locais ignorados em `.local-inputs/relatorios-lucas/modelo-01/`; não armazenam token pessoal. Instalar dependências já usadas no projeto. PowerPoint instalado para os scripts Office.

```powershell
npx.cmd vitest run src/features/relatorios-institucionais/modelo-01 src/features/relatorios-institucionais/modelo-02 src/features/relatorios-institucionais/modelo-03 src/features/relatorios-institucionais/shared src/components/layout/AppLayout.test.tsx --maxWorkers=2 --testTimeout=30000
npx.cmd tsc --noEmit
npm.cmd run build
node scripts/diagnostics/modelo01-visual.mjs --out visual-final
node scripts/diagnostics/modelo01-visual.mjs --replay --out visual-export-final
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/diagnostics/modelo01-render-references.ps1 -Sources .local-inputs/relatorios-lucas/modelo-01/visual-export-final -Output .local-inputs/relatorios-lucas/modelo-01/pptx-renders-final
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/diagnostics/modelo01-office-check.ps1 -EvidenceRoot .local-inputs/relatorios-lucas/modelo-01/visual-export-final
```

Evidências locais: `visual-final/results.json` (14 cenários completos), `visual-export-final/results.json` (nove exports finais), `visual-zero-sp`, `visual-zero-rio`, `pptx-renders-final`, `pptx-zero-sp`, `visual-export-final/office-check/resultado.json`. Arquivos brutos e artefatos de teste não entram no Git.

## Limites e próxima conferência

Sem credencial pessoal disponível para executar a geração com dados reais. Simulação e edição Office comprovam o fluxo e os objetos; não homologam os números imobiliários nem confirmam a disponibilidade histórica da API. Após publicação autorizada, gerar Luxo SP 3T2026 com login e conferir JSON/CSV/PPTX pareados; seguir com os demais oito. Lacunas reais continuam explícitas, sem excluir cidades, completar dados ou inferir dinheiro zero. A investigação pendente do 02 é independente.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`.
