# Modelo 01 — revisão da analista em 08/12/2026

**Autor:** Lucas com Codex. **Implementação:** `5d6cd205`, commit e push feitos por Lucas.
Base da sessão `655fb5aa`, main, origin único, fetch atualizado e árvore limpa na abertura.

Fontes: os PPTX de auditoria Luxo SP e MCMV Sul fornecidos pelo usuário, incluindo
suas anotações e os diagnósticos agregados embutidos. Nenhuma coleta imobiliária nova.

## Correções implementadas

- Equipe e consultoria reutilizam `SpPeopleSlide`/`createSpPeople` do SP atualizado,
  preservando Luiza Araujo; consultoria com 15 pessoas e selos Diretoria editáveis.
- Retrato original de Luiza, 432×432, recuperado sem alteração de bytes do
  preenchimento `ppt/media/image36.png` do slide 27 da referência Luxo SP no Drive.
  Substitui o recorte 170×169. [Fonte](https://drive.google.com/file/d/1sfIeXLjvVyUmLBcKV5O9qICpQbpt5Yex/view).
  SHA256 do PNG: `ad74830e65338d3aadb554a7d4639fde6a174dd702bbc49ca55eff7c21cb4547`.
- Lançamentos e vendas reunidos em uma página de manchetes, com quantidade,
  comparação anual e participação calculadas nas mesmas células exportadas.
- Capa com ilustração vetorial genérica de análise; título compacto na abertura,
  sem imagem de cidade fora do recorte ou invasão do microfone.
- Estudos Geobrain com maior espaçamento; aplicativo repetido removido.
- Colunas com origem zero, rótulos externos e unidades monetárias explícitas;
  participações com amplitude observada, sem escala fixa 0–100.
- Percentuais com uma casa decimal; comparação trimestral/anual nos preços;
  faixas renomeadas e legendas com quebra por largura; numeração física branca.
- Notas definem Luxo = Alto + Luxo, explicam preço da oferta, saldo líquido negativo,
  diferença entre municipal/detalhado e base parcial. Guardas não foram reduzidas.
- Ranking sem bairros elegíveis omitido do cliente; motivos e critérios permanecem
  nos Insights/JSON/CSV. Materiais recebidos: Luxo 27 páginas; MCMV Sul 22 páginas.

## Conferência das dúvidas numéricas

Lançamentos totais do Luxo SP, somados dos agregados mensais do diagnóstico:

| Trimestre | Meses | Soma |
|---|---|---:|
| 1T2025 | 11.067 + 8.441 + 14.918 | 34.426 |
| 2T2025 | 9.426 + 10.983 + 14.020 | 34.429 |
| 3T2025 | 12.127 + 16.024 + 21.463 | 49.614 |
| 4T2025 | 16.743 + 18.867 + 14.005 | 49.615 |

Janelas distintas, sem repetição do mesmo trimestre pelo relatório; isto não certifica
a qualidade da API. VGL 3T2025 = 29.846,901814 milhões e 4T2025 = 29.848,982481
milhões na auditoria: semelhantes, mas diferentes.

Vendas 4T2024: municipal 1.196; faixas detalhadas
94 + 547 + 235 + 130 + 191 = 1.197. Divergência preservada, agora também em rodapé.
Não foi redistribuída uma unidade para forçar conciliação.

Ticket do padrão Luxo = R$ 11.519.755,21 na oferta disponível. Dividir VGV vendido
pelas vendas da família Alto + Luxo mede outro universo e outra ponderação;
não é a fórmula do preço da oferta. Negativos nas faixas são saldos líquidos,
sem informação suficiente para separar vendas brutas e distratos.

## Validação e limites

- Tipos, lint e build de produção passaram.
- Replay dos agregados enviados em Edge: todas as 49 páginas capturadas, sem
  exceções, texto fora dos slides ou colisões entre rótulos das curvas.
- PowerPoint 16.0 abriu/renderizou 27/22 páginas, com 17/14 gráficos editáveis.
  Folhas de contato e páginas anotadas inspecionadas.
- Página real com rede sintética: sucesso, vazio, sem token, falha de catálogo,
  401 e 429/cancelamento; loading Brain lento, navegação/ampliação, Insights e
  downloads JSON/CSV/PPTX. Seis cenários concluídos, sem exceções/overflow.
- 61 testes existentes passaram em execução inicial; quatro regressões novas
  passaram isoladas. Nas execuções integradas finais, 87 asserções passaram,
  mas o processo terminou com `Timeout calling onTaskUpdate` do worker Vitest.
  **Não declarar a suíte integrada aprovada.** Separação dos grupos para nova
  execução foi bloqueada pela revisão automática por falta de créditos do workspace.
- A última troca da foto de Luiza e o ajuste final de posição dos selos não tiveram
  nova renderização PowerPoint completa; imagem original foi inspecionada.
- Não foram observados deploy, nova geração autenticada ou aceite da analista.

Reprodução: `scripts/diagnostics/modelo01-audit-review.mjs`,
`scripts/diagnostics/modelo01-audit-office.ps1` e `scripts/diagnostics/modelo01-visual.mjs`.
Evidências locais ignoradas em `.local-inputs/modelo01-audit-2026-12-08/` e
`.local-inputs/relatorios-lucas/modelo-01/audit-2026-12-08/`.

## Divergências recorrentes — achados, sem nova mudança metodológica

Em 08/12, Lucas relatou reclamações em vários relatórios. O código de cobertura
classifica divergência de fontes separadamente de perda de cobertura: um quadro
pode estar disponível e completo em campos, mas sem igualdade municipal/detalhado.
Modelo 01 e Modelo 03 possuem quadros que priorizam o detalhado e preservam a
série municipal. Maceió possui a decisão D32 específica de Marechal, confirmada
por Lucas com a tela GeoBrain. Não generalizar essa exceção a outros municípios.

Não há evidência para atribuir todas as reclamações a uma só causa. Comparar
mesmo período, território, produto, padrão, fotografia, métrica e fonte é necessário
antes de classificar diferença como bug, lacuna ou contrato diferente. Bugs de
deduplicação e VGL temporal foram corrigidos no Relatório API Excel em 04/12;
isto não prova que expliquem as reclamações atuais de outros módulos.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`. Sem escrita no Monday.
