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
