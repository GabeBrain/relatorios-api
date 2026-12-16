# INCC-DI compartilhado — auditoria dos relatórios

Lucas autorizou continuar nos demais relatórios após a entrega Fortaleza `199515db`.
Abertura em main limpa, origin único atualizado por fetch, 0 atrás/0 à frente.

## Inventário e implementação

| Relatório | Antes | Resultado |
|---|---|---|
| SP institucional | Carregador automático próprio, extraído na entrega Fortaleza | Adaptador antigo preservado; snapshot e fallback de cálculo agora no compartilhado |
| Fortaleza mensal/trimestral | Integrado ao carregador em `199515db`, fallback legado em arquivo local | Toda leitura aponta à fonte compartilhada |
| Maceió mensal/trimestral | Cópia estática de Fortaleza | Hook carrega uma vez por geração e guarda `intro.slides.incc`; gráficos e diagnóstico reutilizam o resultado |
| Modelo01 — Luxo/MCMV | Calculador03 e recuperação02 liam arquivo estático | Worker carrega uma vez, injeta no cálculo e retém a série para prévia/JSON/CSV/PPTX |
| Modelo02 — Imprensa | Cálculo, recuperação monetária e exclusões liam arquivo estático | Worker injeta a mesma série nos três caminhos, inclusive no modo legado de cálculo |
| Modelo03 | Worker calculava com cópia estática de Fortaleza; diagnóstico também estático | Geração no worker carrega e retém a fonte; cálculo e diagnóstico usam o mesmo resultado |
| Panorama Rio | Valores nominais no fechamento | Sem alteração; não introduzir correção INCC |
| Secovi/FIERGS, AELO e Excel | Varredura dos motores sem consumidor INCC identificado | Sem alteração metodológica |

O Atualizador VGV é outra ferramenta, com várias séries selecionáveis em planilhas próprias,
e não foi migrado neste escopo de relatórios. Colunas INCC na exportação de Estimativas de
Vendas não representam um carregador de correção monetária desses relatórios.

## Contrato de desenvolvimento

- Uma única série numérica em `shared/incc-di.json`, movida do SP, sem alterar seus valores.
  Todos os valores históricos comuns ao antigo JSON de Fortaleza coincidem. A cópia antiga
  foi removida e os testes/scripts apontam à série única. Não criar cópias por cidade/UF.
- `shared/incc-loader.ts` usa a série embarcada se contém o fechamento. Quando falta, tenta
  a função oficial `incc-di`, com validação de origem/esquema/meses/valores/hash, timeout e
  cancelamento já existentes. É o INCC-DI nacional; Sinduscon-PR é a fonte de consulta.
- Guardar `ReportInccSource` no resultado e passar `incc.indices` explicitamente a todo
  cálculo monetário dependente, incluindo recuperação de VGV e recálculo após exclusões.
  Exportar não carrega uma nova série: deve conservar a usada na prévia.
- Calculadores puros podem usar o snapshot compartilhado por padrão para fixtures e chamadas
  offline; os caminhos reais de geração carregam antes do cálculo. Não preencher ausência
  de um índice histórico com outro mês. Unidades e preços nominais não passam por INCC.
- Diagnósticos novos identificam série nacional, competência-base, disponibilidade, origem,
  data de consulta e hash; não duplicam a série inteira no registro de proveniência.
  Diagnósticos de registros legados sem a propriedade usam a fonte embarcada explicitamente.
- Regras de preço Geobrain, fatores de correção, universo, períodos e limites de exclusão
  de cada modelo foram preservados. Nenhuma homologação metodológica implícita.

## Validação e limites

- 800 testes/74 arquivos aprovados na suíte Maceió, Modelos01/02/03, consumidores comuns e
  regressões dirigidas SP/Fortaleza. Primeira execução com concorrência ampla teve timeouts
  de carga e revelou total de progresso incompatível no Modelo01; corrigido o total e
  repetida a suíte com dois workers, sem timeouts ou falhas. Teste monetário novo usa
  tolerância de ponto flutuante, sem arredondar o cálculo de produção.
- Após mover o snapshot: 86 testes/9 arquivos aprovados nos antigos importadores e nos
  consumidores. Casos dirigidos verificam série recebida, novembro disponível, recuperação
  de VGV, exclusão de empreendimento, índice ausente, proveniência e cancelamento Maceió/03.
- Edge headless: worker real Modelo03 (novembro), runtimes01/02 dentro de worker, progresso
  de INCC e JSON exportado conferidos com fixtures sintéticas. Evidência local ignorada:
  `.local-inputs/incc-workers-result.json`. O hook Maceió foi conferido por integração
  headless, incluindo cancelamento durante carga; sem ensaio de UI autenticada.
- Tipos, lint e build padrão de produção conferidos. Sem nova coleta autenticada de dados
  imobiliários nem consulta externa real da função de atualização de índice nesta sessão.
  A série de novembro já estava no snapshot verificado; atualizações futuras dependem da
  disponibilidade da função e publicação pela fonte, com falha explícita quando indisponível.
- Regerar relatórios reais após publicação para validar indicadores/avisos no ambiente do
  usuário; fixtures e regressões não substituem homologação numérica.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203)
— `12880538203`. Sem escrita no Monday.
