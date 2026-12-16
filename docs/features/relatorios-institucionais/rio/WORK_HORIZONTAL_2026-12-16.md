# Rio — tipo horizontal no campo work — 16/12/2026

> **Decisão posterior no mesmo dia:** Lucas autorizou a regra global “se tem padrão de preço,
> é condomínio de casa”. O registro abaixo preserva a conferência anterior à decisão. Os10casos
> com padrão passam a casas: resultado15loteamentos e11condomínios, sem pendência de tipo entre
> esses26. Os dois problemas de fotografia permanecem. [Implementação global](../REGRA_HORIZONTAL_GLOBAL_2026-12-16.md).

Lucas enviou `sinduscon-rio-mensal-2026-10-diagnostico (1).json` após a publicação de
`0d8afe9c`. Base desta sessão: main limpa, origin único, fetch confirmado e0/0 em `0d8afe9c`.
Arquivo recebido somente lido; registros individuais não foram copiados para o Git.

## Evidência real

O novo JSON traz `processingVersion=2026-12-16-project-causes-narrative`, os nomes/IDs e os
campos disponíveis dos problemas. O resumo agora fecha:37 páginas e37 estados. São85 causas
individuais (73 do fechamento e12 históricas); não são85 empreendimentos. No fechamento são28
empreendimentos: dois excluídos por fotografia e26 com classificação horizontal não reconhecida.

Os quatro campos de produto consultados pelo motor são nulos nesses26 casos. Porém `work`
contém informação que o leitor ainda ignorava:

| Conteúdo de work | Empreendimentos | Interpretação permitida |
|---|---:|---|
| Loteamento Fechado | 14 | Produto explícito |
| Loteamento Aberto | 1 | Produto explícito |
| Condomínio de Casas/Sobrados | 1 | Produto explícito |
| Alto | 2 | Padrão de preço, não produto |
| Médio | 2 | Padrão de preço, não produto |
| Luxo | 3 | Padrão de preço, não produto |
| Standard | 3 | Padrão de preço, não produto |

Portanto,16 podem ser reconhecidos por tipo explícito e10 continuam sem produto definido.
O nome comercial, dormitórios, área e padrão não autorizam converter esses10 em casas. O conjunto
horizontal do arquivo conserva26 projetos ativos,2.851 unidades de capacidade e688 de estoque.
Esta correção muda o agrupamento, não cria unidades nem recompõe fotografias ausentes.

## Correção

- Campos explícitos existentes continuam prioritários. Se ausentes/vazios, `work` é aceito somente
  quando contém rótulo explícito de loteamento aberto/fechado, condomínio de casas/sobrados ou
  chácaras; não se transforma padrão socioeconômico ou “Fechado” isolado em tipo de produto.
- Quadros de casas podem mostrar o recorte explicitamente identificado como **base parcial**,
  conservando nos Insights/JSON os10 não classificados e a ressalva. A redação distingue preço
  do recorte confirmado de preço do mercado integral; não afirma indisponibilidade total quando
  existe preço válido no subconjunto conhecido.
- Nomes/IDs e evidências dos casos ainda problemáticos permanecem na auditoria. Registros
  reconhecidos deixam a lista de erros, sem modificar o arquivo anterior recebido.
- `processingVersion` passa a `2026-12-16-project-causes-narrative-work-v2`. Notas de classificação
  do quadro identificam o campo misto e a limitação; contrato de preços Geobrain preservado.

## Verificação e continuidade

-63testes Rio aprovados;23testes dirigidos finais após a redação parcial, lint, tipos e build
  aprovados. Regressão do perfil14+1+1+10 conserva estoque, reconhece16 e mantém10 pendências.
- Edge desktop claro/celular escuro com `node scripts/diagnostics/rio-visual.mjs --causes-only --work-products`:
  busca dos casos, narrativa parcial, JSON com10 identidades pendentes e PPTX com textos/auditoria
  conferidos; sem overflow/exceções. Dados sintéticos; sem nova consulta autenticada ou edição no
  PowerPoint desktop. Evidências em `results-work-products.json` no diretório ignorado de QA do Rio.
- Conferência extraída dos26 reais, para revisão local: `.local-inputs/rio-audit-2026-12-16/horizontais-outubro-identificados.csv`
  e JSON equivalente. Não é reexecução integral da API nem comprovação dos resultados após publicação.
- Os dois excluídos por tipologia sem observação emoutubro continuam pendentes: a nova leitura de
  `work` não corrige esse outro problema. Autorizar publicação e regerar outubro; conferir quais
  tipos e preços foram recuperados e resolver a classificação dos10 com evidência da origem.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203)
— `12880538203`. Sem escrita.
