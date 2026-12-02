# Deduplicação de metadados administrativos — Panorama

## Objetivo e evidência

Liberar a coleta de Sorocaba e de qualquer município com o mesmo formato de repetição, sem contar empreendimentos duas vezes nem aceitar conflitos reais. Fonte do diagnóstico: [evidências do contrato](EVIDENCIAS_CONTRATOS_HISTORICO_FIERGS_2026-10-27.md#02122026--sorocabasp-conflito-de-metadado-administrativo-reproduzido). Brutos e replay: `.local-inputs/secovi-sorocaba-2026-12-02/`.

Em 02/12, nove respostas HTTP200 contêm844registros/422IDs. Todos os pares diferem exclusivamente em `administrative_area`. Há duas associações, Sorocaba e Macro Metropolitana Paulista. Hipótese: multiplicação por associação administrativa na consulta upstream; sem acesso ao SQL ou changelog do provedor, não afirmar causa de infraestrutura ou data de introdução. Não há captura anterior de Sorocaba verificada nesta rodada para afirmar quando funcionava. A guarda já existia antes deste incidente; ela expõe o novo formato observado, não comprova regressão recente do consumidor.

## Contrato proposto

- Identidade permanece o ID dentro da cidade/UF validada. Comparar todos os campos atuais, inclusive desconhecidos, exceto a chave explicitamente autorizada `administrative_area` e metadados internos de proveniência já excluídos.
- Aceitar como equivalente somente quando o restante do conteúdo for exatamente equivalente pelo comparador atual. Não arredondar, coagir tipos adicionais, ordenar/remover linhas históricas ou ignorar novos campos automaticamente.
- `administrative_area` é associação administrativa multivalorada, sem participação em métricas ou escopo geográfico. Preservar todos os valores originais distintos, inclusive ausência/null quando recebidos, e as ocorrências com página/fonte em proveniência. Não atribuir silenciosamente um único rótulo preferencial; definir representação determinística documentada, sem mudar DTOs compartilhados inadvertidamente.
- Quantidade, estoque, preço, status, datas, cidade/UF, tipo, coordenadas e histórico divergentes continuam impeditivos. Validação geográfica precede deduplicação. Zero, null e negativos permanecem distintos.
- Contagem recebida/paginação usa registros brutos; contagem de projetos e indicadores usa IDs únicos. Metadados de total da API não são substituídos por total único.
- Nenhuma exceção por município, ID ou período. FIERGS e Secovi recebem a mesma proteção na fronteira de entrada. Revisar usos de `insertBuilding` por SP institucional para evitar mudança involuntária de consumidores externos.

## G0 — Baseline e proteção do trabalho paralelo

Ler instruções vigentes, conferir remotos/identidade e fetch. Preservar alterações locais; pedir autorização se integração exigir árvore suja. Inventariar consumidores de `insertBuilding`, serialização, cache e auditoria. Reutilizar as nove respostas locais; não iniciar nova coleta de cidades. Registrar hash/base e confirmar reprodução pelo código vigente. Aceite: causa reproduzida e escopo de arquivos definido.

## G1 — Implementação na fronteira

Em `domain/building-source.ts`, separar comparação de conteúdo de negócio e agregação de metadados administrativos. Criar helper pequeno para união estável e proveniência, sem dependência nova. Validar formato aceito do campo (texto/null/ausente ou lista de objetos com name textual não vazio); estruturas inesperadas não devem desaparecer na comparação. Garantir funcionamento para duas, três ou mais ocorrências, na mesma página ou em páginas distintas. Conferir normalização interna e fallback público sem modificar política de fallback. Avaliar cache apenas se houver persistência de payload anterior que afete o novo contrato. Aceite: 844registros reais resultam em422IDs,342verticais/80horizontais, com todas as associações recuperáveis e dados numéricos intactos.

## G2 — Aviso e auditoria

Propagar proveniência até `HistoryAudit.source` e CSV existente. Acrescentar colunas explicitamente nomeadas se necessário para valores administrativos, ocorrências recebidas/removidas e fontes/páginas. Um aviso agrupado por tipo explica que repetições administrativas foram consolidadas; detalhes ficam na auditoria, sem centenas de cards e sem notas adicionais no PDF/PPT. Não confundir duplicata de empreendimento com duplicata tipológica histórica. Aceite: nomes/IDs e rótulos rastreáveis, nenhuma perda silenciosa, aviso quantitativo calculado.

## G3 — Testes focados e replay offline

Estender `__tests__/building-source-contract.test.ts`: equivalência administrativa; ordem invertida e terceira associação; repetição idêntica; null/ausente/formato inesperado; mesma/diferente página; conflito em preço, quantidade, status, geografia e histórico continua bloqueado. Verificar que uma ocorrência conflitante não corrompe o item já aceito. Cobrir CSV/avisos sem alterar métricas.

Reexecutar as respostas reais com o coletor/normalizador de produção e rede desabilitada no replay. Comparar saída numérica e históricos com uma entrada de uma única ocorrência por ID, verificando equivalência integral e preservação da proveniência. Testar contagem/paginação bruta844 versus422únicos. Reusar fixtures disponíveis FIERGS2T2026/4T2025 e Secovi sem mudança de período; não chamar isso de validação de geração completa se faltarem fontes temporais. Rodar tipos e testes focados dos consumidores compartilhados afetados. Aceite: erro reproduzido antes, corrigido depois, conflitos materiais ainda rejeitados e controles sem regressão.

## G4 — Registro, commits e publicação

Atualizar a fonte de evidências existente e handoff de cinco linhas no LIVE. Commit isolado com `git add` explícito, sem materiais brutos. Conferir divergência, autoria e gate documental; apresentar commits e pedir autorização antes do push. Nenhuma migration, alteração de autenticação ou edição de Dashboard/Corretor/Sinduscon. Se algum consumidor compartilhado exigir mudança metodológica, registrar e resolver antes de publicar.

## G5 — Ensaio publicado e retorno ao provedor

Após autorização/publicação, Gabriel gera Secovi Sorocaba1T2023–2T2026, baixa CSV e PPT/PDF e verifica fim da coleta, ausência de duplicação, alerta agrupado e exportações. Conferir os arquivos devolvidos contra o replay; só então declarar comportamento corrigido em produção. Demais períodos/cidades não têm aceite presumido.

Preparar mensagem técnica ao provedor com as duas URLs da primeira página, IDs90154/90157, valores administrativos e comparação dos campos, sem credenciais. Solicitar confirmação das associações e correção da cardinalidade upstream. Não enviar mensagens automaticamente. A robustez do consumidor pode avançar sem aguardar essa investigação; conflitos novos continuam visíveis e exigem análise.

## Handoff

### Execução G0–G4 — 02/12

G0: main em85493fcf, fetch profissional GabeBrain,2locais/0remotos, somente pastas paralelas não versionadas preservadas. Consumidores compartilhados SP identificados e testados. Sem integração nova nem consulta API.

G1: `insertBuilding` compara todos os campos exceto `administrative_area` validado como texto/null/ausente; listas de objetos com name textual não vazio são aceitas na adaptação transitória; demais formatos são rejeitados. Proveniência guarda cada associação com presença/valor/fonte/página. Campo escalar fica null quando há múltiplos rótulos, sem eleger arbitrariamente uma região. Erro material é verificado antes de qualquer mutação. Paginação continua usando contagens brutas.

G2: coluna CSV `associacoes_administrativas` guarda JSON das ocorrências; aviso único `ADMINISTRATIVE_DUPLICATES_MERGED` conta empreendimentos consolidados no cubo. Nenhuma alteração de componente visual, PDF ou PPT. Metadados permanecem em HistoryAudit.source.

G3: replay offline real844→422IDs, sem erro; 60testes aprovados/1skip anterior, cobrindo fonte, auditoria, contratos editoriais e consumidores SP.11controles locais2T2026/4T2025 e outros recortes passaram sem divergência crítica, fluxo independente fechado e séries de preço equivalentes. Tipos aprovados. Limite: não houve geração completa Sorocaba nem exportações reais; novas colunas/aviso devem ser conferidos no G5 junto à geração publicada.

G4: implementação e evidências locais preparadas para commit explícito. G5 aguarda autorização de push/publicação e ensaio de Gabriel. Sem homologação externa presumida.

- Feito: plano geral preparado a partir da reprodução real de Sorocaba.
- Evidência: diagnóstico local422pares; origem de infraestrutura não confirmada.
- Pendente: implementar G0–G4 e obter autorização para publicação.
- Próximo: executar CTA; ensaio real de Gabriel no G5.
- Arquivos: este plano, fonte de evidências, building-source, auditoria/avisos e testes afetados.


### Compatibilidade transitória — 02/12/2026
- Feito: aceitos texto/null/ausente e lista de objetos com name não vazio, preservando objetos completos (inclusive IDs) e fonte/página na auditoria. Registro único com lista não produz aviso de deduplicação; somente ocorrências realmente repetidas.
- Evidência: 61 testes passaram, 1 skip preexistente; replay local Sorocaba 844 registros → 422 IDs; teste de mistura dos formatos nas duas ordens, inválidos e conflitos materiais.
- Pendente: confirmação de publicação pelo Edgar e resposta real com o novo formato; nenhuma coleta nova nesta rodada.
- Próximo passo: autorizar push, publicar e conferir os dois formatos no ambiente relevante antes de homologar.
- Arquivos: building-source.ts, generation-notices.ts, building-source-contract.test.ts e este plano.
