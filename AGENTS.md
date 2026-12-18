# AGENTS.md

**Operação corporativa** · [Destino, manutenção e recuperação](ROTINA_CORPORATIVA_2026-12-16.md). Confira o destino atual antes de usar instruções históricas. Assistência padrão breve, guiada por etapas ou direta sem sugestões proativas. Respeite a escolha na sessão e mantenha alertas essenciais.


Carregamento dos relatórios: referência visual executável é `shared/ReportGenerationPanel.tsx`, extraído do painel efetivo SP institucional. Novos modelos reutilizam banner compacto/cartões responsivos por `ReportLoading`; não recriam lista própria ou logo grande. Modelo 03 reúne critérios e ressalvas em Insights do analista e no diagnóstico JSON.

<!-- PROTOCOLO-SESSAO v3 -->
## Protocolo de sessão

Vale para qualquer agente (Claude, Codex, Lovable) e qualquer pessoa trabalhando neste repo.
Existe para que toda sessão comece do mesmo ponto e termine com o trabalho visível para os outros.
Nada aqui bloqueia trabalho.

### Abertura — antes de alterar qualquer arquivo

1. `git remote -v` — descubra **todos** os remotes antes de comparar qualquer coisa. Um fork tem
   dois: `origin` (a sua cópia) e `upstream` (o repositório do time). Não presuma que só existe um.
2. `git fetch --all` — em toda sessão, sem exceção. Os contadores abaixo valem apenas até o último
   fetch: um ref velho relata "em dia" com toda a confiança, e está errado.
3. Compare contra **cada** remote que existir:
   - `git rev-list --left-right --count origin/main...main`
   - `git rev-list --left-right --count upstream/main...main`, se houver `upstream`
4. Agir conforme o caso, **por remote**:

| Situação | O que fazer |
|---|---|
| Em dia, árvore limpa | Seguir. Não dizer nada. |
| Atrás do remoto, árvore limpa | `git pull --ff-only` e **avisar em uma linha** o que entrou. |
| Atrás do remoto, árvore suja | **Não puxar.** Avisar o que há de novo lá e perguntar antes. |
| À frente do remoto | Avisar quantos commits locais existem e desde quando. Não empurrar sozinho. |
| Divergiu (à frente **e** atrás) | Avisar e perguntar. Nunca resolver merge sem o humano. |

**Num fork, estar em dia com o `origin` não diz nada sobre o `upstream`.** É a leitura enganosa
mais comum: o `origin` limpo dá sinal verde enquanto o repositório do time está dezenas de commits
à frente. Relate os dois, sempre, mesmo que um esteja zerado.

Nunca usar `git pull` sem `--ff-only`, e nunca `rebase`/`reset` de histórico já publicado — os
repos são conectados ao Lovable e reescrever histórico corrompe o projeto do outro lado.

### Fechamento — ao encerrar uma entrega

1. Commit isolado, com `git add <caminhos>` explícito. **Nunca** `git add .` ou `-A`: há agentes
   trabalhando em paralelo na mesma árvore.
2. Entrada no documento vivo do projeto, quando a alteração for relevante.
3. **Reportar o que ficou local:** quantos commits estão à frente do remoto e desde quando.
4. **Perguntar se quer enviar.** Nunca fazer `git push` por conta própria — o push dispara
   build/deploy no Lovable e é decisão de quem está tocando a entrega.

Trabalho que não volta para o remoto é invisível para o resto do time e para qualquer leitura
automática. Isso não é regra de conformidade: é a diferença entre o time ver seu avanço ou não.

### Quando você não consegue verificar

Agente sem navegador, sem token, sem credencial ou sem o serviço no ar não consegue confirmar
comportamento em runtime. Isso é limite de ambiente, não falha de tarefa. Nesse caso:

1. **Diga o que não deu para verificar, e por quê.** Nunca omita o passo, nunca conclua por
   plausibilidade, nunca escreva "funcionando" sobre o que você não observou.
2. **Proponha o equivalente headless.** Quase toda checagem manual tem uma versão automatizável:
   em vez de abrir a planilha no Excel, afirme sobre o objeto que a biblioteca gera antes de
   gravar. Costuma custar menos que o passo manual e passa a valer para sempre.
3. Só então siga com o resto da tarefa.

Relatar o limite é entrega, não desistência. Inventar a verificação é o único erro grave aqui.

### Conflito em documento vivo

Os `LIVE_*.md` são logs append-only: todo mundo insere no topo da mesma seção, então colidem em
qualquer trabalho paralelo mesmo sem ninguém discordar. Onde houver `.gitattributes` com
`LIVE_*.md merge=union`, o Git mantém os dois lados sozinho e não abre conflito.

Se ainda assim conflitar, **a resolução é somativa**: preserve todas as entradas dos dois lados,
em ordem decrescente de data. Nenhuma entrada é descartada, resumida ou reescrita — não existe
"escolher um lado" num log. Rotação também não descarta: entradas antigas são movidas sem edição
para `docs/projetos/historico/`, conforme a seção *Rotação* de `docs/projetos/README.md`.

Para conferir que nada se perdeu, use a identidade do merge de três pontos:

```
resolvido = base + (local − base) + (upstream − base)
```

**Somar os dois lados diretamente está errado** — duplica as entradas da base comum e produz um
número que nunca fecha.

### Vínculo com o Monday

**Regra fixa: nunca escreva no Monday por conta própria.**

O Monday é território humano. Nenhum agente — Claude, Codex, Lovable — cria card, comenta,
move status, altera prazo ou responsável sem que uma pessoa peça explicitamente, naquela
sessão, para fazer aquilo. Não há exceção por "a tarefa claramente terminou" nem por
"o commit dizia que concluiu".

O que fazer, em vez disso:

| Situação | Ação correta |
|---|---|
| O trabalho corresponde a um card | **Propor**: "isto fecha o card X — quer que eu comente lá?" e esperar |
| A pessoa pediu ("atualiza o Monday") | Fazer, e dizer o que foi escrito |
| Nenhuma das duas | Não tocar no Monday. Registrar no documento vivo |

Propor é bem-vindo; agir sozinho, não. A diferença é que a proposta custa uma linha e a
pessoa decide em dois segundos, enquanto um comentário indesejado já está no card de todo
mundo e não sai mais.

**Para leitura, o Monday é livre.** Consultar cards para entender contexto — o que está em
andamento, quem é o responsável, qual o escopo acordado — é encorajado, e é para isso que
existe o `MONDAY_MAP.md`. A restrição é só de escrita.

O que a automação faz sozinha: atualiza o painel do Observatório e regenera os documentos
vivos no Drive. O Monday fica de fora, por decisão.

#### Referência ao card no documento vivo

Toda entrada de documento vivo que corresponda a um card traz o campo:

- **Monday:** [Nome do card](https://brain381753.monday.com/boards/<board>/pulses/<itemId>) — `<itemId>`

O link é obrigatório, não só o número: quem lê o doc precisa chegar ao card em um clique.
Este campo é referência, não escrita — ele vive no documento, não no Monday.

Board principal: `Backlogs & Roadmaps` — `18398428946`.
Board de execução semanal: `Entregas` — `18398428948`.
<!-- FIM PROTOCOLO-SESSAO -->

## Documentos vivos por projeto (regra de sincronização)

O repositório abriga três projetos — **Dashboard GeoBrain** (Edgar), **Área Quanti** (Lucas) e
**Rebrain/plataforma** (Gabriel). Cada um tem um documento vivo em [`docs/projetos/`](docs/projetos/README.md)
com três eixos: **Desenvolvimentos**, **Etapas** e **Pendências**.

Sempre que você fizer uma alteração relevante (novo motor, endpoint, regra, correção
significativa, mudança de fluxo/UI) que será sincronizada via git (`push`), **atualize o doc
vivo do projeto afetado** antes do push: adicione uma entrada em *Desenvolvimentos* e ajuste
*Etapas*/*Pendências*. Ao dar `pull`/merge, leia as entradas novas para se situar.
Ver a convenção completa em [`docs/projetos/README.md`](docs/projetos/README.md).

- Dashboard GeoBrain → `docs/projetos/LIVE_dashboard-geobrain.md`
- Área Quanti → `docs/projetos/LIVE_area-quanti.md`
- Rebrain → `docs/projetos/LIVE_rebrain.md`

As alterações podem vir do **Lovable**, do **Codex do Lucas** (sobretudo Área Quanti) ou da equipe.
Registre no doc o autor/origem real, mas determine o ambiente pela funcionalidade alterada — nunca
pela ferramenta que gerou o commit. Antes de push/merge, execute
`npm run check:live-docs -- <base> <head>`.

## Fluxo de entrega: `main` direta

Este repositório valida as entregas pela publicação da **`main`**. Portanto, todo trabalho de
produto deve ser desenvolvido, testado, documentado e commitado diretamente na `main`.

- Não criar branches de feature, correção ou experiência; uma feature pode ficar isolada na
  estrutura de `src/features/`, mas sua integração Git é direta na `main`.
- Antes de iniciar alterações, confirmar `git branch --show-current` = `main`, atualizar a base e
  checar a árvore de trabalho.
- Antes de publicar, executar as validações aplicáveis e `npm run check:live-docs -- <base> <head>`.
- Branches locais criadas por engano devem ter seus commits aplicados na `main` e ser removidas
  após a confirmação de que não há trabalho exclusivo nelas.

## Padrão obrigatório: GeoApiScopeEngine

Para qualquer tela que use filtros geográficos e chamadas à API GeoBrain, usar o padrão
`GeoApiScopeEngine` (`src/features/shared/geo-api-scope-engine/`). Fluxo obrigatório:

1. Carregar `/public-api/monitored-cities` (paginando `links.next`).
2. Limitar UF/município às cidades disponíveis para o token.
3. Exigir UF antes de município; ao trocar UF, limpar município.
4. Bloquear chamadas pesadas de histórico até escopo válido.
5. Sem fallback silencioso para `municipios-br.json` (IBGE) — em erro, exibir a falha
   ao usuário e não carregar dashboard/relatório.

Referência funcional original: Relatórios Secovi (`src/pages/TestesArquitetura.tsx`).
Dashboard GeoBrain e CID legado usam o mesmo padrão. Consuma via
`GeoApiScopeSelector` + `useGeoApiScope` do módulo compartilhado.

### Identificação do colaborador (foco por projeto)

Para personalizar as sugestões, descubra **quem é o colaborador ativo** rodando
`git config user.name` e `git config user.email` e cruze com o mapa abaixo. O **projeto foco**
dessa pessoa determina qual doc vivo priorizar nas sugestões de próximo passo.

| Colaborador | git user.email | Projeto foco | Doc vivo |
|---|---|---|---|
| Gabriel | `gabriel.gomes@brain.srv.br` | Rebrain (plataforma) | `docs/projetos/LIVE_rebrain.md` |
| Edgar | _(a confirmar)_ | Dashboard GeoBrain | `docs/projetos/LIVE_dashboard-geobrain.md` |
| Lucas | _(a confirmar)_ | Área Quanti | `docs/projetos/LIVE_area-quanti.md` |

Se a identidade não bater com ninguém do mapa, **pergunte em qual projeto a pessoa está focando**
antes de sugerir próximos passos. O foco é um padrão, não uma trava: se a pessoa pedir algo de
outro projeto, atenda normalmente.

### Ritual de saudação (resumo de status por ambiente)

Quando a interação começar com uma **saudação** ("oi", "olá", "bom dia", "boa tarde",
"boa noite" e variações), antes de responder ao pedido:

1. Consulte `git status`, `git log` desde as entradas mais recentes e os três docs vivos. Não
   altere docs apenas por cumprimentar: reconcilie-os somente quando um commit/merge relevante
   estiver sem registro ou quando Etapas/Pendências estiverem comprovadamente desatualizadas.
2. Responda com um **resumo por ambiente/funcionalidade** (Dashboard GeoBrain, Área Quanti e
   Rebrain, incluindo suas features): última alteração relevante com **data, autor e nome da
   funcionalidade**, estado da etapa e até duas pendências prioritárias. Diga claramente se
   houver árvore de trabalho suja ou `documentação pendente`.
3. Para cada commit relevante sem doc vivo, registre (ou proponha registrar, se faltar contexto)
   uma entrada com ambiente, autor, hashes e impacto em Etapas/Pendências, conforme
   `docs/projetos/README.md`. Commits pequenos de uma só entrega podem ser agrupados.
4. **Depois de apresentar as pendências mais latentes**, pergunte se há algum bug específico que o
   autor queira endereçar. Se não houver, sugira um próximo passo natural focado no projeto do
   colaborador ativo, derivado das Etapas/Pendências.

## Guidelines de frontend — Rebrain

### Backend gerenciado — confirmado por Gabriel em 12/11/2026

Quando Gabriel disser "Supabase do Lovable" neste projeto, significa **Lovable Cloud**, backend gerenciado do Rebrain (`mxinpvcqzbfbzjodhgtz`), não o Supabase próprio Brain Apps. Assumir ausência de acesso administrativo direto dos agentes por MCP/CLI. Preparar migrations e consultas de conferência para execução manual por Gabriel no Lovable; não declarar aplicação pela existência do arquivo ou pelo push. Não pedir que Gabriel copie/exporte a service role gerenciada: ela permanece no ambiente das Edge Functions. Integrações externas devem ter um contrato autenticado próprio, sem transferir a service role ou expor SQL arbitrário. Qualquer mudança desse acesso exige evidência nova, específica deste projeto.

### Carregamento obrigatório com identidade Brain

Toda ferramenta nova e todo fluxo de carregamento alterado no Rebrain, inclusive POC e funcionalidades em implementação, deve usar `src/components/feedback/BrainLoadingState.tsx`. Consultas que impedem a análise usam a variante `overlay`, logo Brain visível, etapa e tempo real; processamento local usa a mesma identidade e permite cancelar. Campos usam a variante apropriada, preservando a identidade visual. Não substituir por texto, spinner genérico ou progresso fictício. Verificar o estado carregando no navegador com resposta deliberadamente lenta, além dos estados de sucesso, vazio e erro. Esta obrigação vale para todos os autores.

Antes de desenvolver ou alterar interface React, leia
`docs/architecture/FRONTEND_GUIDELINES.md` e o `DESIGN_SYSTEM.md`. Classifique o pedido, reutilize
o padrão/componente existente e cubra os estados de página aplicáveis. Páginas de feature são lazy
por padrão; exceções duradouras (novo primitive, token, fluxo ou desvio de lazy-loading) devem ser
registradas em `docs/architecture/FRONTEND_DECISIONS.md`. No handoff, informe o padrão reutilizado e
os estados verificados. Essas regras se aplicam a Lovable, Codex do Lucas e qualquer outro autor.

## Handoff de relatórios automatizados — Lucas (14/10/2026)

Para iniciar/retomar essa frente, leia `docs/handoffs/lucas-relatorios-2026-10-14/README.md` na ordem do índice e atualize `STATUS.md` com evidência do ambiente da sessão. O pacote transfere somente relatórios automatizados; Corretor V3 e unificação Quanti 2026 seguem com Gabriel. Preservar políticas Secovi/FIERGS, regressões 2T2026/4T2025 e domínios paralelos. Férias Lucas a partir de 19/10: plano curto propõe um piloto, sem presumir quatro entregas ou execução durante férias. Permissão GitHub confirmada não prova API/Drive/Lovable. Push/ensaios reais continuam sujeitos a autorização conforme protocolo. Fontes brutas no Drive ou `.local-inputs/`, nunca credenciais no pacote.

## Corretor de Vocacionais

Sempre que alterar qualquer comportamento, regra, prompt, schema, migração, extração ou fluxo relacionado ao **Corretor | Estudos Vocacionais**, atualize também:

`docs/features/corretor-vocacionais/LIVE_regras_corretor_vocacionais.md`

Use uma nova seção de versão no documento live quando regras forem adicionadas, removidas, renomeadas, reclassificadas entre determinísticas e IA/LLM, ou quando o fluxo de análise mudar.

## Relatórios institucionais — contrato comum de interface e padrões (Lucas, 24/11/2026)

### Produto horizontal — regra global de Lucas, 16/12/2026

Empreendimento **horizontal com padrão de preço reconhecido é Condomínio de Casas/Sobrados**.
Usar `src/features/shared/horizontal-product.ts` em todos os motores que classificam horizontais.
Produtos explícitos (loteamentos, chácaras, terreno etc.) prevalecem sobre o padrão de preço de
outro campo. Preservar os campos brutos, as políticas de universo por entidade e as validações
da fotografia histórica; não transformar segmento Horizontal sozinho ou categoria desconhecida
em casas. Quando o padrão vem do histórico, passar a fotografia selecionada pelo motor, sem
buscar outro mês silenciosamente. Regra e evidências permanecem no diagnóstico/Insights.
[Escopo e validação](docs/features/relatorios-institucionais/REGRA_HORIZONTAL_GLOBAL_2026-12-16.md).

### Contrato de preços obrigatório por padrão — Lucas, 15/12/2026

Todo relatório desenvolvido ou alterado neste repositório deve usar, por padrão, o contrato de
preços do Geobrain, consumindo `src/features/relatorios-institucionais/shared/geobrain-price-contributions.ts`
(`geobrain-market-v1`) para os indicadores a que esse contrato se aplica. Não criar outra fórmula
local ou presumir que o relatório usa média simples ou ponderação pela oferta restante.

- Universo de preços: plantas **Padrão**, com estoque histórico positivo, excluindo **Futuro**.
- Ticket da oferta: `Σ(qty × price) ÷ Σqty`.
- Preço por m²: `Σ(qty × price) ÷ Σ(qty × private_area)` — razão das somas, sem média de razões.
- Usar os operandos históricos da competência; sem preço/área cadastral atual, zero presumido ou
  preenchimento silencioso quando faltam tipo de planta, quantidade, preço ou área.
- Preservar quantidades do universo próprio de estoque/vendas/lançamentos: filtro de preço não é
  autorização para excluir unidades desses indicadores. Registrar fórmula, universo e lacunas no diagnóstico.
- Exceção metodológica exige decisão explícita do responsável, registrada na documentação e nos
  testes. Regras já confirmadas para outro indicador, como ticket de vendas = VGV vendido ÷ unidades
  vendidas no Modelo 01, continuam sendo exceções explícitas; não reinterpretá-las como ticket da oferta.

Esta é uma instrução de desenvolvimento para todos os relatórios, inclusive novos modelos.
A inclusão desta regra não comprova migração ou homologação dos motores existentes.

SP institucional, Fortaleza, Maceió e Modelo 03 pertencem à mesma ferramenta. Modelos 01/02 e próximos relatórios devem reutilizar os componentes de `src/features/relatorios-institucionais/shared/`:

- `ReportSlideControls.tsx`: navegação numérica como Maceió, Anterior/Próximo, slide ativo, título e ampliação comum. Títulos completos ficam no tooltip; numeração física acompanha prévia/exportação, sem renumerar o material de origem internamente.
- `ReportLoading.tsx`: animação/identidade do SP institucional via BrainLoadingState, contida na página do relatório, sem cobrir menu lateral. Etapas/percentuais/tempo reais e cancelamento permanecem; não criar outra animação por modelo.
- `standard-families.ts`: equivalência global confirmada: **Compactos = Compacto; MCMV = Econômico; Médio Padrão = Standard, Médio e Médio-Alto; Luxo = Alto e Luxo**. Não pedir reconfirmação por cidade/novo relatório. Preservar padrões brutos quando o quadro pede esse detalhamento; categorias desconhecidas não são descartadas nem atribuídas arbitrariamente.
- `incc-loader.ts` + `incc-di.json`: relatórios com correção pelo INCC-DI usam a série nacional compartilhada, carregada uma vez por geração e retida para prévia, diagnóstico e exportação. Não criar JSON por modelo/cidade/UF. Recuperações de VGV e recálculos após exclusões recebem a mesma série da geração. Mês ausente exige tentativa de atualização e falha explícita, sem adotar o índice anterior. Preservar a política monetária de cada relatório; não introduzir INCC em indicadores nominais. Ver `docs/features/relatorios-institucionais/INCC_COMPARTILHADO_2026-12-15.md`.

A identidade visual do conteúdo dos slides e os filtros específicos de cada modelo podem variar. A configuração de entidade/cidade/RM/período do Modelo 03 foi explicitamente preservada por Lucas. Leia também `docs/features/relatorios-institucionais/PADRAO_COMPARTILHADO.md` e a decisão de24/11 em `docs/architecture/FRONTEND_DECISIONS.md` antes de implementar novo modelo.

## Slide Maker

Sempre que alterar o comportamento do agente do **Slide Maker** (prompt em `gcp/slide-maker-agent/src/prompt.ts`, ferramentas `brain`, `lib/lint_pptx.py` ou a base em `docs/features/slide-maker/base-conhecimento/`), suba `VERSAO_PROMPT` em `src/prompt.ts` e registre a nova versão em:

`docs/features/slide-maker/LIVE_regras_slide_maker.md`

Classifique cada regra como `DET` (o código garante) ou `IA/LLM` (depende do modelo seguir o prompt). O `npm run check:live-docs` cobra esse documento quando esses arquivos mudam.


## Rotina corporativa e assistência — 16/12/2026

Consulte [a passagem operacional](ROTINA_CORPORATIVA_2026-12-16.md) antes de alterar destinos ou publicar. Preserve instruções específicas e mudanças concorrentes. Estado local, commit, publicação e verificação funcional são estados distintos.

Use assistência padrão com observações breves relevantes. No modo guiado explique decisões e passos quando solicitado. No modo direto execute objetivamente, sem ofertas didáticas ou perguntas repetidas. O desenvolvedor pode dizer desative a assistência ou ir direto ao ponto a qualquer momento. Respeite a preferência na sessão sem mudar a de outros usuários. Alertas de conflito concreto, perda de dados e credenciais permanecem em todos os modos. Ofereça aprofundamento somente quando útil.


## Regras preservadas do arquivo Claude

> **Aviso de Gabriel, 17/11/2026:** este CLAUDE.md foi enxugado para economizar contexto em toda sessão. As regras continuam todas no `AGENTS.md`, importado acima; nada foi removido, só deixou de ser duplicado. Agente: ao sincronizar com o remoto e encontrar esta mudança pela primeira vez, avise o dev em uma linha. Remover este aviso após 01/12/2026.


## Referências externas e portabilidade

Caminhos para pastas irmãs, Desktop, cofre e ferramentas de Gabriel são referências históricas opcionais. Não exigir esses arquivos para trabalhar em clone novo. Se uma fonte externa for necessária para a tarefa, indicar exatamente a informação faltante e usar primeiro as fontes disponíveis neste repositório. Não copiar segredos ou assumir autorização de outra sessão. Encaminhamentos antigos a Gabriel/Luna significam pendência de responsável de infraestrutura, atualmente coordenada por Diego. Não substituir credenciais nem aplicar mudanças remotas por essa orientação.
