# Empresas e Empregados — área de trabalho

Pasta de referência da nova página **Empresas e Empregados** do ambiente Rebrain.

- **Rota:** `/rebrain/empresas-empregados`
- **Monday:** [reBrain — Empresas e Empregados](https://brain381753.monday.com/boards/18398428946/pulses/12880655319) — `12880655319`
- **Fonte de Empregados:** RAIS, publicada pela Base dos Dados no BigQuery.
- **Fonte de Empresas:** CNPJ da Receita Federal via Base dos Dados/BigQuery, agregado municipal e cache publicado no backend.
- **Estado:** Empresas e Empregados implementados; histórico abaixo descreve o escopo inicial da V1, não o estado atual de Empresas.
- **Plano terminal:** [`PLAN_LUNA_EMPREGADOS_V1_2026-09-03.md`](PLAN_LUNA_EMPREGADOS_V1_2026-09-03.md).

## Materiais a depositar aqui

- `DEVELOPMENT.md` anexado por Diego no card do Monday;
- workbooks XLSX usados em Blumenau e Rio Verde;
- consultas SQL ou notas metodológicas que tenham acompanhado os workbooks;
- exemplos de saída esperada e comentários de quem utiliza o relatório.

Arquivos reais podem conter dados sensíveis ou ser grandes. Antes de versioná-los, conferir conteúdo,
tamanho e necessidade de anonimização. Se o material for apenas insumo transitório, registrar sua
origem neste README e mantê-lo fora do Git após produzir fixtures ou documentação derivada.

## Referência técnica já localizada

O protótipo atual está fora deste repositório, em `Quanti/quanti-system-hub`:

- `scripts/build-rais-municipio-workbook.mjs` — gerador municipal baseado em vínculos RAIS;
- `Detalhes de Desenvolvimento/Docs/datagoal/16-workbook-rais-municipal-bigquery.md` — contrato e validação de Rio Verde/GO.

Esse protótipo é evidência e ponto de partida. A nova feature deverá possuir contrato próprio,
backend protegido, cache/auditoria no Supabase do Rebrain e experiência web orientada a pessoas.

## Escopo fechado da primeira versão

Empregados e Empresas são relatórios independentes. A V1 implementa somente **Empregados**:
um município brasileiro e um ano por relatório, exploração web e XLSX gerado localmente.
O seletor usa o catálogo municipal nacional aplicável à RAIS, com busca por texto e escolha assistida;
o código IBGE é resolvido pela Edge Function, sem depender de uma chamada externa no navegador. O backend valida o
Bearer GeoBrain, consulta a RAIS no BigQuery e compartilha snapshots agregados pelo Supabase entre
usuários e sessões. A aba de evolução histórica, disponível sob demanda após a geração do relatório,
mostra somente a série anual de vínculos ativos em 31 de dezembro (1985–2025), com cache compartilhado
por município e versão. Salários, setores, ocupações, comparações e batch nacional permanecem fora desta versão.

### Ponte BigQuery

As consultas RAIS são executadas pela identidade de workload do Cloud Run do Sistema Quanti, no
serviço `gcp/bigquery-proxy`, e não por chave privada no Supabase. A Edge Function Rebrain chama
somente a rota HMAC fechada `/v1/rais-employees`. Para ativar a ponte, configurar no Supabase do
Rebrain `BIGQUERY_PROXY_URL` e `BIGQUERY_PROXY_HMAC_SECRET`; o segundo deve coincidir com
`PROXY_HMAC_SECRET` do Cloud Run. O Cloud Run precisa de `BIGQUERY_BILLING_PROJECT` e permissões
BigQuery para sua identidade vinculada.

Empresas aparece apenas como capacidade desabilitada. O `DEVELOPMENT.md` descreve a futura fonte
Receita/CNPJ e orienta seus contratos, mas nenhum download, batch, banco ou relatório de Empresas
faz parte desta versão.

## Empresas — seleção nacional (01/12/2026)

Por autorização de Lucas, a seleção de Empresas usa o mesmo catálogo nacional pesquisável de Empregados. Não há limitação aos municípios monitorados do Geobrain. UF precede município, e a troca de UF limpa município e resultados. O catálogo é uma lista de seleção; não garante a existência de CNPJ em toda competência. O código IBGE é confirmado no backend e somente dados publicados/obtidos da fonte são exibidos, com sua competência real, sem impor uma competência nacional única.

Autenticação Geobrain, cache, limites da preparação e tratamento de fonte vazia/erro continuam existentes. O navegador não consulta BigQuery nem tabelas diretamente. Não há consulta de Empresas antes de sessão e município válidos ou com a aba inativa.

Validação: `node scripts/diagnostics/companies-national-scope-visual.mjs` testa Rio do Sul/SC (IBGE4214805), sucesso, carregamento, preparação, vazio, erro, sem token e troca de UF usando respostas sintéticas. SELECT real em `basedosdados.br_rf_cnpj.estabelecimentos`, janela fevereiro–julho/2026, retornou maio/2026 com 16.379 estabelecimentos ativos (`situacao_cadastral = '2'`); competência mais recente retornada nessa janela para a conta conectada. Não equivale a nova materialização no Rebrain. BigQuery job `job_Rdx4t32e8FakFf7vcFD2HcmB26K8`.
