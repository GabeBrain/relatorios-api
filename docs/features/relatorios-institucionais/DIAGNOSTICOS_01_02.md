# Diagnósticos dos Modelos 01 e 02

Formato aditivo 2.0.0, 01/12/2026. `schema` e todos os campos anteriores são preservados; mesmos dados em download JSON e auditoria embutida no PPTX.

## Onde começar

1. `review.counts`: separa disponível completo, disponível parcial, aguardando fonte e aguardando aprovação. Fonte concluída não significa base íntegra.
2. `review.attention`: slides a revisar, páginas físicas e IDs de ocorrência.
3. `review.issues`: aviso original deduplicado, classificação, severidade, slides/páginas/dependências e encaminhamento sugerido. IDs valem somente nesta geração. Classificação por regras textuais não comprova causa na origem.
4. `review.slides`: células de `slides[].tables` (inclusive tabelas auxiliares não necessariamente impressas) com tabela/linha/coluna, referências, páginas possíveis, zeros e negativos. `reasonCode: not-recorded-by-cell` significa que o motor não forneceu causalidade nessa granularidade; consultar ocorrências, sem atribuir motivo especulativo. Percentual indefinido pode ser denominador zero, sinal ou ausência.
5. `review.sources`: coleta, faixa observada, competências cadastrais ausentes, campos faltantes, consultas adicionais e recuperações. Dependência não prova causalidade específica de uma célula.

## Simulações que não alteram o relatório

`review.slides[].aggregationAudit` registra somas bloqueadas: município, UF, métrica, janela exata, grupo, filtro aplicado, unidade e motivos retornados pelo calculador. `simulation.applied` permanece false. `knownSubtotal` soma apenas os contribuintes válidos da mesma chamada; zero observado conta como válido. `removeOne` só apresenta total quando não restarem outros bloqueadores. Sem contribuintes válidos, subtotal é null.

Não se conhece o volume ausente: `unknownExcludedValue` e `excludedSharePercent` ficam null. O subtotal não mede o mercado inteiro nem prova tolerância aceitável. Comparações exigem universo comum. Filtro aplicado é indicado, mas sua função não é exportada como código; contexto é o slide/grupo da chamada.

`impactAssessment` informa os limites: não há simulação automática de exclusão individual de empreendimentos/tipologias ou de médias ponderadas de preço. No Modelo 01, períodos/cidades não são removidos. No Modelo 02, a política autorizada de 01/12 abaixo distingue apresentação e tratamento efetivo; comparativos suprimidos são null, com motivo registrado. Novos metadados não constituem homologação nem autorização editorial.

## Privacidade e compatibilidade

Somente agregados, cidades/UFs e mensagens sanitizadas já produzidas pelo motor. Sem credenciais, cabeçalhos, payloads individuais, endereços ou IDs de empreendimentos. Datas e duração refletem os registros disponíveis; duração inválida é null. A lista de páginas de uma célula corresponde ao slide, não ao posicionamento exato em suas continuações.

## Valores não aplicáveis por oferta zero

No ranking de preço do Modelo 02, preço indefinido com oferta detalhada zero na mesma linha é registrado como `not-applicable` / `zero-stock-no-price`. O preço continua null, não zero. `coverageAudit.notApplicableValues` conta essas células; `review.counts.notApplicableCells` separa-as de perdas de dados. Estoque desconhecido ou positivo não autoriza essa dispensa. Exclusões e falhas reais continuam afetando a cobertura.

## Modelo 02 — aplicação autorizada em 01/12

[Contrato completo](modelo-02/POLITICA_PERIODOS_VALIDOS_2026-12-01.md). Prioriza excluir até três empreendimentos identificados e recalcular a cidade, mantendo seus demais empreendimentos. `slides[].projectExclusions` informa ID/nome, cidade/UF, motivo, indicador/janela e valor obtido; a divulgação desses identificadores/nomes nas exclusões aplicadas foi solicitada por Lucas. Não exporta endereço nem histórico bruto.

Se a falha não puder ser isolada/recalculada individualmente, `aggregationAudit.treatment` registra o subtotal com até duas cidades excluídas por cálculo. `treatmentDecision` registra também recusas. A simulação continua `applied:false`; a aplicação real não deve ser inferida dela. `periodTreatment` declara limites e aplicação observada nesta geração; `review.slides[].impactAssessment.applied` considera tratamentos municipais e de empreendimentos.

`periodPolicy`, `summary.omittedPositions/omittedIds` e `editorial.action: omitted-unavailable-periods` explicam períodos/posições sem base publicável. Notas completas em `exclusionFootnotes`, CSV e PPTX editável; continuações podem aumentar as páginas físicas. Cobertura original permanece auditável e pode continuar parcial apesar do slide calculável. Modelo 01 conserva as regras anteriores.
