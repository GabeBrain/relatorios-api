# Imprensa — novas consultas e levantamento das cinco regiões

30/11/2026 · Codex/Lucas · base `1e40e788`, main limpa, origin único atualizado na abertura.

## Evidência recebida

Cinco diagnósticos 3T2026 da pasta pessoal Trabalho/Auditorias, sem incorporar arquivos brutos ao Git. Norte usa a versão `(2)`. O Sul é de 27/11, anterior à recuperação monetária; os demais são de 30/11. Todas as 1.775 fontes de 355 municípios terminaram completas e com HTTP 200; conclusão HTTP não garante competência ou campo presente.

| Região | Municípios | Fontes | Requisições | Posições parciais | Cidades com bloqueio temporal/padrão |
|---|---:|---:|---:|---:|---:|
| Sul | 77 | 385 | 523 | 8 | 7 |
| Norte | 18 | 90 | 98 | 8 | 2 |
| Nordeste | 79 | 395 | 471 | 8 | 5 |
| Centro-Oeste | 29 | 145 | 161 | 8 | 2 |
| Sudeste | 152 | 760 | 919 | 13 | 10 |

Há períodos anteriores ao cadastro recente de pesquisa, retrospectos descontínuos e meses faltantes em cidades antigas. `survey.since` não comprova ausência de dados anteriores nem a cadência histórica de cada mês. O relatório pessoal discrimina as 26 cidades, meses, trimestres e evidências; problemas de fotografia/duplicidade são relacionados à parte. Não foi aplicada exclusão de cidades ou coorte.

Campinas recebeu dezembro/2025 e janeiro/2026 com grupo ausente, estoque 108 nos dois meses e 108 lançamentos em dezembro. O JSON agregado não vincula esse bloco a dormitórios ou tipologia individual. Quartos ajudam a reconhecer casas/apartamentos, mas não determinam padrão comercial; a série já é Vertical. Santa Cruz do Sul conserva pendência monetária de maio/2026 no diagnóstico antigo: saldo líquido zero não comprova VGV zero.

## Consultas implementadas

- Depois da coleta base e recuperação de VGV, o planejador localiza competências requeridas que faltam nas séries por padrão e cujo zero não é confirmado pelo calculador existente. Não repete meses com zero observado nem altera calendário ou `since`.
- Para cada alvo, refaz o mês por Padrão e Tipologia, no mesmo endpoint temporal, cidade/UF/Vertical e intervalo mensal inclusivo. Consulta curta serve para confrontar a resposta longa, sem presumir decomposição mensal de indicadores trimestrais.
- Grupos ausentes também geram alvos. Por cidade com esse problema, repete uma vez o histórico detalhado no endpoint v2 já utilizado; não inventa filtro de ID ou endpoint novo.
- Mesma fila com dois consumidores, intervalo 500ms, paginação validada, autenticação, pausa global429 e cancelamento. Quantidade de tarefas e progresso incluem as tentativas reais; worker retém respostas, sem trazer históricos para a página.
- `coverageInvestigationVersion: 2026-11-30-v1`; cada fonte tem `coverageInvestigations` com competência, motivo, auditoria da resposta adicional, HTTP/completude/falha e `applied:false`. CSV acrescenta linhas `investigacao-cobertura`. Evidência de dormitórios do detalhe sem padrão histórico separa estoque, quartos e padrão cadastral atual, sem nomes/endereço/token.
- Nenhuma dessas respostas substitui automaticamente a fonte original, estima padrão, rateia unidades ou modifica cálculo regional. A recuperação monetária anterior conserva seu contrato próprio. Esta entrega amplia investigação, não declara todos os bloqueios resolvidos.

## Validação e limite

Suíte02/03:234testes/17arquivos aprovados; teste adicional de zero confirmado e reexecução dirigida:8/8aprovados. Build/TypeScript e lint dirigidos aprovados. O planejador evita calcular fotografias de janelas sem ausência e reutiliza calculador por cidade. Testes cobrem consulta curta, agrupamento alternativo, histórico repetido uma vez, falha422 auditada, fonte original intacta e distinção entre zero observado/confirmado e lacuna.

Sem credencial pessoal configurada para consultas de script nesta sessão: as novas consultas ainda precisam de geração autenticada no aplicativo após publicação autorizada. O relatório Word/PDF é derivado dos cinco JSONs recebidos, sem atribuir a eles resultados de tentativas ainda não executadas. Não houve contato com provedor, escritaMonday, push ou deploy.

Relatório pessoal: PDF de12páginas renderizado pelo Edge a partir do conteúdo consolidado e conferido visualmente página a página. O runtime de documentos/LibreOffice não está disponível; `render_docx.py` falhou por ausência de `pdf2image`, e a exportação nativaPDF do Word não concluiu. A versãoOOXML interna foi criada pelo Word e validada estruturalmente (19partesXML/11tabelas, acentos íntegros), mas a paginaçãoWord não foi conferida; apenas oPDF revisado é a entrega final noDesktop. Nenhum desses binários pessoais foi versionado.

## Retomada

Após publicar e gerar novamente, comparar as observações de `coverageInvestigations` com as originais. Distinguir competência recuperada na consulta curta, disponível apenas por tipologia, ainda ausente, classificação pendente ou discrepância municipal/detalhe. Só então definir recuperação reconciliada ou encaminhamento ao provedor com cidade, competência e campo. Qualquer recorte para publicação exige decisão humana e universo fixo entre comparações.
