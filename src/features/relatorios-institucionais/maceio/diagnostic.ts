import {reportInccAudit} from '../shared/incc-loader';
import { maceioUsesDetailedStock } from './stock-policy';
import { maceioCities, maceioPeriod, maceioReference,maceioSlideTitle, type MaceioSelection } from './model';
import type { MaceioGenerationState } from './useMaceioMarket';
import { buildMaceioLaunchSeries, buildMaceioPattern } from './intro-data';
import { buildMaceioMarketSlide, maceioSourceMonths, type SlideSource } from './market-slides-data';
import { buildOfferPriceSlide } from './offer-price-data';
import { buildRemainingSlide } from './remaining-data';
import { buildCagedSlide } from './caged';
import { maceioMonetaryPolicy } from './criteria';
import {HORIZONTAL_PRODUCT_RULE} from '@/features/shared/horizontal-product';
import { auditMaceioSource } from './source-audit';
import { maceioHorizontalProduct } from './classification';
import { auditMaceioStock } from './stock-audit';
import {auditMaceioCapacity} from './capacity-audit';

export type DiagnosticGeneration = Pick<MaceioGenerationState, 'phase' | 'startedAt' | 'finishedAt' | 'blueprint' | 'report' | 'intro'>;
type Status = 'available' | 'source-pending' | 'method-pending' | 'editorial-review' | 'not-implemented';
interface DiagnosticSlide { number: number; title: string; referenceTitle:string; status: Status; issue: string | null; values: unknown }

/** Only calculated slide aggregates and explicit source metadata leave this boundary. */
export function buildMaceioDiagnostic(selection: MaceioSelection, state: DiagnosticGeneration) {
  const reference = maceioReference(selection.periodicity), intro = state.intro ?? null;
  const slides: DiagnosticSlide[] = reference.slides.map(definition => {
    const page = definition.number;
    const base: DiagnosticSlide = { number: page, title: maceioSlideTitle(page,selection),referenceTitle:definition.title, status: 'editorial-review', issue: null, values: null };
    const calculated = (value: { issue: string | null }, methodPending = false): DiagnosticSlide => ({
      ...base, status: methodPending ? 'method-pending' : value.issue ? 'source-pending' : 'available', issue: value.issue, values: value,
    });
    if (page >= 9 && page <= 14) return calculated(buildCagedSlide(page, selection, intro?.caged));
    if (page === 17) return calculated(buildMaceioPattern(selection, intro));
    if (page >= 16 && page <= 20) return calculated(buildMaceioLaunchSeries(page, selection, intro));
    if (page >= 21 && page <= 40 && ![29, 39].includes(page)) {
      const value = buildMaceioMarketSlide(page, selection, intro?.slides ?? null, maceioMonetaryPolicy(selection));
      // No INCC series is silently selected or presented as homologated.
      return calculated(value, value.money && maceioMonetaryPolicy(selection) === 'unconfirmed');
    }
    if (page >= 41 && page <= 60) {
      const value = buildOfferPriceSlide(page, selection, intro?.slides ?? null, 'geobrain-market-v1');
      return value.kind === 'editorial' ? base : calculated(value);
    }
    if (page >= 61) {
      const value = buildRemainingSlide(page, selection, intro?.slides ?? null, 'geobrain-market-v1');
      return value.kind === 'editorial' ? base : calculated(value);
    }
    return base;
  });
  const statuses: Status[] = ['available', 'source-pending', 'method-pending', 'editorial-review', 'not-implemented'];
  const sources = intro?.slides;
  const collectionStatus = (items: SlideSource[] | undefined) => ({ requested: items?.length ?? 0,
    completed: items?.filter(source => source.complete).length ?? 0,
    failed: items?.filter(source => !source.complete).length ?? 0,
    emptyCompleted: items?.filter(source => source.complete && !source.rows.length).length ?? 0 });
  const metadata = (items: SlideSource[] | undefined, closingOnly = false) => (items ?? []).map(source => ({
    city: source.city, metric: source.metric, group: source.group, complete: source.complete,
    rows: source.rows.length, issue: source.issue, failure: source.failure ?? null, endpoint: source.endpoint ?? null,
    zeroMonths: source.complete && source.metric!=='details'
      ? (closingOnly ? [maceioPeriod(selection).end.slice(0,7)] : maceioSourceMonths(selection)).filter(month=>!source.rows.some(row=>String(row.period).slice(0,7)===month)) : [],
    audit: auditMaceioSource(source, closingOnly ? [maceioPeriod(selection).end.slice(0, 7)] : maceioSourceMonths(selection)),
  }));
  return {
    schema: 'maceio-diagnostic-v1', generatedAt: state.finishedAt ?? new Date(state.startedAt).toISOString(),
    generationStatus: state.phase,
    selection: { uf: selection.uf, city: selection.city, territory: selection.territory, periodicity: selection.periodicity, year: selection.year, position: selection.position },
    period: maceioPeriod(selection), cities: [...maceioCities(selection.periodicity)],
    reference: { file: reference.file, sourceId: reference.sourceId, slideCount: reference.slideCount },
    homologated: false,
    auditVersion: 'maceio-source-audit-v3',
    collection: { vertical: collectionStatus(sources?.sources), horizontal: collectionStatus(sources?.horizontal), commercial: collectionStatus(sources?.commercial) },
    criteria: { horizontalProductRule:HORIZONTAL_PRODUCT_RULE, prices: 'geobrain-market-v1', monetaryIndex: maceioMonetaryPolicy(selection), monetaryBase: maceioPeriod(selection).end.slice(0, 7),
      ivvCalendar:'Same reconciled monthly IVV as the current chart for the 25 chart months; approved historical reference retained before that displayed window. Failed current calculations remain null; reference and engine values retained in ivvOrigins. Analyst review 2026-12-15.',
      capacityUniverse:'projects with positive closing stock or explicit Ativo in closing history; include all valid closing typology capacities; zero-stock active projects add capacity/count, never final stock; current registry status never fills history',
      launchPattern:'distinct projects, historical pattern in launch-month snapshot before current registry standard; ambiguous families blocked; current-year positive launch units with no project in the same city/family cannot be displayed as zero silently',
      rankingShares:'slide 36: neighborhoods over the top 9 displayed; cities over the full regional total; signed quantities apply only to a panel with visible negative values',
      horizontalUniverse: { excluded: ['Condomínio de Chácaras'], confirmedBy: 'Lucas, com confirmação do analista em 18/11/2026', reconciliation: 'full-source-before-exclusion', ambiguousClosed: '10 scoped project exceptions = Condomínio de Casas; other projects use explicit product, recognized project price standard or selected-month positive bedrooms; unresolved remain pending' },
      emptyPeriods: 'completed-scoped-scan-as-zero; failed scans and missing numeric fields remain unavailable',
      launchesByTypology: 'explicit flow preferred; missing flow derived from historical qty only in project launch month, zero in other eligible months; authorized by Lucas 2026-11-19; monthly municipal reconciliation required; no current catalog or stock differences',
      stockAuthority: 'API; Marechal Deodoro/Vertical selected closing month uses detailed eligible snapshots by Lucas decision 2026-11-19; municipal mismatch remains audited; reference deck is not a numerical target',
      partialData:'Authorized by Lucas 2026-11-23: isolate inconsistent projects per calculation; preserve valid projects, log excluded coverage, never fill missing snapshots/prices/areas. IVV uses the same covered cohort for the entire window; unreconciled area rates remain null.',
      horizontalClassification: '10 ID/city/AL/Horizontal exceptions retained; recognized price standard in project or selected historical month = Condomínio de Casas/Sobrados by global rule of Lucas 16/12/2026. Existing selected-month positive-bedroom inference authorized on 19/11/2026 retained. Explicit products take precedence; zero/missing bedrooms never infer open/closed lots. Chácaras excluded.',
      patternGrouping: { Compacto:'Compactos', Econômico:'MCMV', Standard:'Médio Padrão', Médio:'Médio Padrão', 'Médio-Alto':'Médio Padrão', Alto:'Luxo', Luxo:'Luxo' } },
    summary: Object.fromEntries(statuses.map(status => [status, slides.filter(slide => slide.status === status).length])) as Record<Status, number>,
    partialSlides:slides.filter(slide=>slide.values&&typeof slide.values==='object'&&'warnings' in slide.values&&Array.isArray(slide.values.warnings)&&slide.values.warnings.some((warning:unknown)=>typeof warning==='string'&&warning.startsWith('Base parcial:'))).map(slide=>slide.number),
    slides,
    horizontalClassificationAudit:(sources?.horizontal??[]).filter(source=>source.metric==='details').map(source=>({
      city:source.city,complete:source.complete,rule:'project-standard-or-historical-bedrooms-v2',
      automaticProjects:new Set(source.rows.filter(building=>!maceioHorizontalProduct(building)&&maceioHorizontalProduct(building,maceioPeriod(selection).end.slice(0,7))).map(building=>String(building.building_id??building.id??'')).filter(Boolean)).size,
    })),
    stockReconciliation: {
      vertical: auditMaceioStock(sources?.sources, maceioCities(selection.periodicity), maceioPeriod(selection).end.slice(0, 7)).map(audit=>({...audit,selectedSource:maceioUsesDetailedStock(audit.city,'Vertical')?'detailed':'reconciled',decision:maceioUsesDetailedStock(audit.city,'Vertical')?'Lucas 2026-11-19: detailed API adopted; raw mismatch retained':null})),
      horizontal: auditMaceioStock(sources?.horizontal, maceioCities(selection.periodicity), maceioPeriod(selection).end.slice(0, 7)),
      commercial: selection.periodicity === 'quarterly' ? auditMaceioStock(sources?.commercial, ['Maceió'], maceioPeriod(selection).end.slice(0, 7)) : [],
    },
    capacityComparison:{vertical:auditMaceioCapacity(sources?.sources,maceioPeriod(selection).end.slice(0,7)),horizontal:auditMaceioCapacity(sources?.horizontal,maceioPeriod(selection).end.slice(0,7))},
    sources: {
      monetaryIndex:reportInccAudit(sources?.incc,maceioPeriod(selection).end.slice(0,7)),
      vertical: metadata(sources?.sources), horizontal: metadata(sources?.horizontal, true), commercial: metadata(sources?.commercial, true),
      launches: intro?.cities.map(city => ({ city: city.city, unitsComplete: city.unitsComplete, buildingsComplete: city.buildingsComplete, issues: city.issues, failures: city.failures ?? [] })) ?? [],
      caged: intro?.caged ? { snapshotVersion: intro.caged.report?.snapshotVersion??null, publishedThrough: intro.caged.report?.publishedThrough??null, coverageStart: intro.caged.report?.coverageStart??null,referenceMonth:intro.caged.report?.end??null,requestedMonth:intro.caged.requestedEnd??maceioPeriod(selection).end.slice(0,7),
        delivery: intro.caged.delivery?.kind??(intro.caged.report?'online':null), verifiedAt: intro.caged.delivery?.verifiedAt??null,
        failure: intro.caged.failure?{code:intro.caged.failure.code,httpStatus:intro.caged.failure.httpStatus}:null } : null,
    },
    limits: ['Diagnóstico de conferência; não equivale à homologação.', 'Preços usam geobrain-market-v1: plantas Padrão com estoque positivo, pesos por qty e razão das somas para m²; capacidade cadastral é apenas comparação.', maceioMonetaryPolicy(selection) === 'INCC-DI' ? 'VGL/VGV corrigidos pelo INCC-DI até o mês de fechamento; série autorizada por Lucas em 17/11/2026.' : 'Valores corrigidos pelo INCC permanecem indisponíveis até a definição da série.'],
  };
}
