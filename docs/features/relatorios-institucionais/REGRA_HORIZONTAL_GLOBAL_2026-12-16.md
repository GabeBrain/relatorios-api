# Produto horizontal — regra global — 16/12/2026

Decisão expressa de Lucas: “Se tem padrão de preço é condomínio de casa. Pode colocar como regra
pra todos os relatórios.” Publicação autorizada ao concluir. Origem: Codex/Lucas, base `abbcb774`
em main; único remoto origin na base `0d8afe9c`, com um commit local anterior desde16/12às14:58.

## Contrato

`src/features/shared/horizontal-product.ts` centraliza o vocabulário e a decisão. No segmento
Horizontal, Compacto/Compactos, Econômico/MCMV, Standard, Médio, Médio-Alto, Médio Padrão, Alto,
Luxo e Super Luxo identificam Condomínio de Casas/Sobrados. Aceita padrão cadastral ou o padrão
da fotografia informada pelo motor. Não varre outros meses nem modifica a origem.

Loteamento Aberto/Fechado/Comercial, Condomínio de Chácaras e Terreno explicitamente informados
prevalecem sobre padrão ou rótulo de casas em outro campo. Horizontal, Fechado isolado, Futuro
ou categoria desconhecida não são novos padrões de preço. Políticas antigas que tratam Futuro
como marcador temporal continuam próprias da entidade; não há nova inferência global por nome,
quartos ou preço numérico. Exceções por IDs e inferências históricas já autorizadas permanecem
limitadas aos motores de origem. Fotografias incompletas continuam excluídas/advertidas.

## Consumidores

| Motor | Integração |
|---|---|
| Rio | Classificação detalhada, quadros de casas, preços e narrativa; regra em critérios JSON e Insights |
| Maceió mensal/trimestral | Vocabulário comum, padrão da competência e campos de cadastro; mantém revisão de10IDs, inferência histórica e exclusão de chácaras |
| Fortaleza mensal/trimestral | Detalhamento, preços, introdução e grupos temporais; universo e exclusões preservados |
| Modelo03 | Produto por planta da fotografia selecionada; critérios JSON registram a regra |
| Secovi V2/V3 e FIERGS | Política de produto compartilhada, mantendo elegibilidade própria: Secovi aceita casas; FIERGS aceita casas/loteamentos e exclui chácaras |
| SP institucional e Modelos01/02 | Motores de segmento vertical: não criar universo horizontal artificial |
| API Excel | Exporta campos brutos atual/histórico; não é classificador de produto, valores preservados |
| Sinduscon Curitiba manual/PDF | Sem classificador horizontal GeoBrain a adaptar |

## Conferência de outubro/Rio

O novo diagnóstico recebido conserva14loteamentos fechados,1aberto,1condomínio explicitamente
nomeado e10padrões de preço. Pela decisão posterior, são **15loteamentos e11condomínios** entre
os26antes desconhecidos. O agregado original informa26ativos,2.851unidades de capacidade e688de
estoque; classificação não corrige nem substitui essas quantidades.

Oceânico Monsenhor Ascâneo (16509, tipologia29703) e Estância Pernambuco (73885, tipologia118862)
continuam com fotografia incompleta. Os nomes/IDs/campos/evidências seguem em JSON/Insights;
resolver tipo de produto não recupera uma fotografia ausente. O arquivo contém casos afetados,
não todos os históricos necessários para uma nova geração autenticada.

## Validação e limites

Suíte compartilhada cobre padrões nos consumidores, prioridade de produto, segmento incorreto,
categoria desconhecida, preservação dos campos e fotografia selecionada. Integração Rio reproduz
14+1+1+10, conserva totais e preços e produz quadros/narrativa de casas sem falsa lacuna de tipo.
Suíte ampla inicial:1434testes passaram; oito expectativas/compatibilidades de classificação
foram corrigidas e duas falhas de seleção FIERGS reproduzidas no código anterior `abbcb774`.
Retestes:485testes Secovi/FIERGS aprovados em59arquivos (2skip), incluindo fechamento2T2026 e
4T2025;502testes passaram no recorte final de40arquivos, com um novo teste histórico corrigido
para a data completa exigida pelo contrato. Reteste compartilhado final:17/17 aprovados.
Build TypeScript/Vite e ESLint dos arquivos alterados aprovados.

Edge headless com fontes interceptadas: desktop1440/claro e celular390/escuro aprovados para
os26casos pela regra global. Insights mostra a regra e a identificação dos excluídos; JSON
confirma14loteamentos fechados+1aberto+11casas, zero falsa pendência de tipo e contagem de estados
igual à paginação. PPTX nativo conserva tabela, narrativa e auditoria XML. Resultado em
`.local-inputs/relatorios-lucas/rio/visual-2026-12-15/results-global-products.json`.
Outros11cenários do Rio também aprovados: sucesso desktop/celular, causas realmente desconhecidas
desktop/celular, estresse, vazio, erro de catálogo, sem token, pausa429, falha de fonte e competência
incompatível. Reutiliza cartões Brain, controles, tabs e exportação existentes; não altera fluxo de
carregamento. Resultado em `results.json` no mesmo diretório local.

Limite preexistente: `free-scopes-selection.test.tsx` tem duas falhas de renderização de
`report-scope`, tanto com a política anterior quanto com a nova. Comparação executada trocando
somente `entity-policy.ts` pela versão `abbcb774` e restaurando o arquivo automaticamente;
registro local `horizontal-baseline-ui.log`. Não alterar essa seleção nesta entrega.
Fixtures e artefatos locais ficam em `.local-inputs/`; nenhum token ou histórico bruto no Git.
Sem nova coleta autenticada ou homologação do fechamento de outubro nesta sessão.
