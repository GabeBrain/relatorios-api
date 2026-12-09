# Maceió — revisão do analista de outubro/2026

09/12/2026 · Lucas com Codex · base `d4c830b4`, main limpa e origin 0/0 após fetch.

Fonte: `maceio-mensal-2026-10-editavelv2.pptx`, fornecido por Lucas, SHA-256
`c7967c270d032c4ffaa39a66d1ffc06984eeb1f111639f5f7b57932c9e4959d8`.
Caixas do analista e imagens de comparação foram inspecionadas; o arquivo original não foi alterado.
Brutos e capturas ficam em `.local-inputs/relatorios-lucas/maceio/review-2026-12-09/`.

## Preços: correção reutilizada do SP

A correção SP de 08/12 (`2677f668`, `d4c830b4`) resolve uma diferença de método,
não apenas arredondamento. Maceió usava estoque como peso e média dos m² individuais,
incluindo Garden/Cobertura. O contrato `shared/geobrain-price-contributions.ts` usa:

- plantas **Padrão**, com estoque histórico positivo, excluindo **Futuro**;
- ticket: `Σ(qty × price) / Σqty`;
- m²: `Σ(qty × price) / Σ(qty × private_area)`;
- capacidade, preço e área da própria competência. Ausência fica sem valor e é auditada.

Prévia, ampliação, PPTX e diagnóstico passam a selecionar `geobrain-market-v1`.
A opção explícita antiga `stock-weighted` permanece apenas para compatibilidade e comparação
dos testes históricos; não é o padrão do produto. O diagnóstico identifica método, contribuição,
denominador, exclusões e campos faltantes. Não há nova consulta imobiliária.

O mesmo critério alcança preços por padrão/dormitório, série de preços, área média e horizontal.
Quantidades continuam no universo integral dos empreendimentos ativos; exclusão de uma planta
do preço não descarta seu estoque/capacidade dos quadros quantitativos.
VGV usa ticket exibido em reais inteiros × quantidade / 1 milhão; total usa o ticket geral,
como no SP. Isso não comprova os totais de capacidade da geração real.

## Matriz dos apontamentos

| Slides mensais | Pedido/evidência | Entrega e limite |
|---|---|---|
| 9–14 | Outubro CAGED já disponível | Causa comprovada: BigQuery e contingência estavam até set/2026, carga de 17/11. Agendamento ativado pelo usuário nesta sessão; atualização de dados ainda depende da conclusão do job. |
| Todos | Montserrat | Fonte da prévia e do PPTX alterada. Exportador nativo recebe opção de fonte por modelo; demais consumidores mantêm o padrão anterior. Textos incorporados em artes/imagens não são reescritos. |
| 17 | Alto lançado em 2026; quatro famílias | De-para existente já inclui Alto + Luxo em Luxo, Standard + Médio + Médio-Alto em Médio Padrão. Não há cadastro granular anexado que identifique o lançamento faltante; não foi criado empreendimento nem volume fixo. Conferir cadastro/competência na nova geração. |
| 18,20,27,38 | Iniciar no mesmo mês três anos antes e destacar os aniversários | 37 fechamentos, out/23–out/26 nesta edição; caixas nos quatro outubros, mantendo a soma móvel de 12 meses. |
| 21,28 | Rodapé até mês do panorama | Nota dinâmica `Obs: *Até 10/26`, acima da arte do rodapé. |
| 23,24,34,35 | out/25 e out/26 | Rótulos dinâmicos abreviados; trimestral preserva seu período. |
| 36 | Participações e remover aviso | Bairros sobre o total dos nove exibidos; cidades sobre o total regional completo. Aviso de grupos adicionais removido desse quadro. Vendas negativas continuam com sinal, sem participação percentual enganosa. |
| 42,43 | Centralizar valores de quatro dormitórios | Segmentos pequenos mantêm rótulo centralizado sobre a barra e fio-guia; segmentos grandes permanecem internos. |
| 45 | Suavizar linha/destacar mês | Curva monotônica compartilhada, sem ligar lacunas; destaques anuais do mês do panorama. |
| 46 | Manter desde 2014 e atualizar anos recentes | Histórico desde 2014 restaurado. Valores da referência homologada continuam até sua cobertura ago/26; depois, motor com balanço obrigatório. Referência × motor e origem por célula preservadas. Atualizar retrospectivamente 2024/25 com outro método exige conciliação: não substituir a referência por uma fórmula ainda divergente. |
| 50–54 | Valores, variações, legenda, sinal de igual | Novo cálculo de preços; legenda `Variação (%)`; variação numérica sem `=`. Sem forçar os percentuais dos prints. |
| 56–60 | Preços não batem | Novo contrato comum. Os prints misturam capital e Maceió + RM; comparar a mesma população/competência na nova geração. Não afirmar R$13.897 ou outro gabarito como reproduzido sem a fonte pareada. |
| 66 | Área média e preços | Pesos por capacidade e razão das somas, com auditoria; extremos observados e estoque preservados. |
| 67 | Valores omitidos | Segmentos positivos estreitos passam a ter rótulo externo; valores abaixo de 0,1% ficam como `<0,1%`, sem parecer zero. |
| 69 | Ticket/VGV e capacidade | Ticket e VGV corrigidos; auditoria de capacidades adicionada. Total do arquivo 19.818 vs print 20.163 não foi artificialmente preenchido. |
| 73 | Remover média geral e corrigir preços | Média geral misturando casas/lotes removida da capital. Preços por produto usam contrato comum. |
| 75,76 | Oferta lançada/contagem não batem; oferta final OK | Auditoria compara capacidade de fechamento, plantas ofertadas, cadastro e últimas tipologias observadas. Print 6.647/28 projetos vs arquivo 6.084/26 exige diagnóstico real; sem alterar contagem para coincidir. |
| 77 | Preços por tipo/casas | Mesmo cálculo por capacidade histórica e população Padrão; categorias de produto e exclusão de chácaras preservadas. |

## CAGED: evidência de ambiente

- Consulta somente leitura ao BigQuery confirmou `published_through=2026-09-01`,
  `loaded_at=2026-11-17 20:21:02.987129+00`, 23.751 agregados.
- [MTE publicou outubro/2026](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/acoes-e-programas/programas-projetos-acoes-obras-e-atividades/estatisticas-trabalho/novo-caged/2026/outubro/).
- Prints do Cloud Shell do usuário: Scheduler em `us-central1` tinha zero jobs; carregador
  tinha somente `mxl8t` (falhou) e `fm8vj` (concluiu), em 17/11.
- Job existente: `--start 201701 --publish`, sem `--end` nos argumentos; conta própria do
  carregador. Nenhuma credencial foi copiada para o repo.
- Usuário concedeu `roles/run.invoker` **somente no job** à conta existente e criou
  `caged-mte-diario`, `0 8 * * *`, `America/Sao_Paulo`, OAuth, endpoint v2 `jobs/...:run`.
  Estado **ENABLED**, próxima execução 10/12/2026 11:00 UTC (08h Brasília).
- Disparo via Scheduler solicitado, mas ainda sem `lastAttemptTime` e com status -1;
  logs vieram vazios e nenhuma execução nova apareceu. Não há prova de disparo automático.
- Usuário iniciou diretamente `caged-mte-loader-tlnr4` em 09/12. Última evidência:
  Started=True e runningCount=1, aguardando conclusão.
- Conferir conclusão, nova versão/competência no BigQuery e depois a cadeia Edge/proxy.
  Snapshot local continua setembro até existir novo agregado verificado. Configurar um gatilho
  não atualiza automaticamente esse asset nem comprova que o frontend usou a fonte online.

## Verificação e pendências

Commit de implementação: `7a5bc3a2`. 356/356 testes em 38 arquivos aprovados; lint e build de produção aprovados.

Testes com pesos desiguais distinguem o contrato antigo do novo, cobrem Padrão/Garden/Cobertura,
Futuro, metadados faltantes, ticket/área/m²/VGV, janelas e auditoria sem cadastros individuais.
XML do PPTX verifica Montserrat. Prévia headless inspecionada em 24 cenários (12 slides,
desktop claro e celular escuro), com Montserrat carregada e sem overflow/erro de página.
Reutilizados `MaceioReportSlide`, renderizadores locais, curva monotônica e exportador compartilhado.
Carregamento e configuração geográfica não foram alterados.

Não houve coleta imobiliária autenticada, homologação numérica dos prints, publicação Lovable
ou escrita Monday. Nova geração/JSON de outubro é necessária para reconciliar capacidade,
classificação do 17 e preços. Execução CAGED e acionamento pelo Scheduler permanecem em conferência.

**Monday:** [Panorama Maceió / SINDUSCON](https://brain381753.monday.com/boards/18398638577/pulses/13149406169) — `13149406169`.

## Atualização da evidência CAGED — 09/12, após a carga

Os estados anteriores de carga/agendamento pendente acima são o histórico da investigação.
Novos prints identificaram `tlnr4` manual ativa e `xdp87` disparada pelo Scheduler, que falhou
com 412 ao tentar criar o lock já existente; nenhum bloqueio foi removido.
O acionamento automático, portanto, foi confirmado.

Consulta independente comprovou publicação no BigQuery em `2026-12-09T13:44:10.006815Z`,
competência **outubro/2026**, versão
`ece889a81b6835a4ebde569b878e97cf46aa6b099990ad26848f106103e6b7a5`.
Contingência local regenerada dos agregados desta versão, 118 meses e 23.954 células,
sem microdados. Todas as grades reconciliam setores/total e UFs/Brasil.

SELECT independente por mês, UF e setor conferiu os saldos abaixo:

| Mês | Brasil total | Brasil construção | AL total | AL construção |
|---|---:|---:|---:|---:|
| mai/26 | 82.477 | 12.717 | 79 | −74 |
| jun/26 | 138.102 | 13.228 | 2.804 | 353 |
| out/26 | 3.271 | −15.486 | 650 | −377 |

Maio e junho receberam ajustes retroativos na nova publicação; os testes foram atualizados
com valores da consulta independente, sem fixar os resultados da versão anterior.
27 testes de CAGED/regressão de outubro aprovados. Novembro continua sem cobertura;
fallback em novembro identifica outubro como mês efetivo. Fonte online autenticada e
encerramento final da execução não foram observados; publicação do snapshot foi comprovada.
Asset e correções do relatório permanecem locais, aguardando autorização de push.
