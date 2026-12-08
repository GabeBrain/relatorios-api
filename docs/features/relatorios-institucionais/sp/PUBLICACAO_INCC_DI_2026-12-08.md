# Publicação da função INCC-DI — Lovable Cloud

08/12/2026 · Rebrain · Lucas/Codex. Publicação do backend ainda não observada.

## Texto para colar no Lovable

Publique no backend Lovable Cloud deste projeto a Edge Function `incc-di`,
usando os arquivos `supabase/functions/incc-di/index.ts` e `handler.ts` da main.
Mantenha `verify_jwt = false`, como definido em `supabase/config.toml`: a função
entrega somente a série econômica pública INCC-DI/FGV. Não requer novos secrets
nem token do Geobrain. A origem e a descoberta do XLSX estão fixadas no código.

Após publicar, teste `GET /functions/v1/incc-di`. A resposta deve ser HTTP 200,
com `schema: "incc-di-v1"`, `series: "INCC-DI"`, `source` da página SindusconPR,
`retrievedAt`, `sha256` e `indices`. Na conferência de 08/12, há 71 meses desde
2021-01, incluindo `2026-10: 1304.539` e `2026-11: 1307.004`. Se a fonte já tiver
publicado meses posteriores, preserve os novos meses oficiais. Confirme também
o preflight OPTIONS e `Access-Control-Allow-Origin: *`.

Informe o resultado da publicação e da consulta real. O frontend SP já consulta
essa função quando faltar o INCC do mês selecionado e mostra aviso recuperável
quando o mês ainda não foi publicado ou a fonte estiver indisponível.

## Conferência feita nesta máquina

- Handler executado contra a página e o XLSX oficiais: 200, 71 índices,
  nenhuma diferença para os valores do snapshot atualizado.
- XLSX observado: `https://sindusconpr.com.br/wp-content/uploads/2026/12/INCC-DI.xlsx`.
- SHA256: `d3b3bbd5d5db6a03db374eca9886e9930acd3c78f12f0039ef873565e40d1124`.
- Handler descobre o endereço de download vigente, sem fixar esse caminho datado.
- Testes locais não comprovam publicação da Edge Function no backend gerenciado.

**Monday:** [Institucional SP mensal/trimestral](https://brain381753.monday.com/boards/18398638577/pulses/13149411648) — `13149411648`.
