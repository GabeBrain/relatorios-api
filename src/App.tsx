import { Component, lazy, Suspense, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { legacyStudyHref, studyHref, portfolioHref } from './features/corretor/lib/study-navigation';
import GeobrainAccessProvider from './features/corretor/components/GeobrainAccessProvider';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppLayout } from '@/components/layout/AppLayout';
import { BrainLoadingState } from '@/components/feedback/BrainLoadingState';
import { PanoramaExportGate } from './features/panorama-secovi-fiergs/components/PanoramaExportGate.tsx';
import MapaLegado from './pages/MapaLegado.tsx';
import Home from './pages/Home.tsx';
import ApiExplorer from './pages/ApiExplorer.tsx';
import TestesArquitetura from './pages/TestesArquitetura.tsx';
import Assistente from './pages/Assistente.tsx';
import AreaQuanti from './pages/AreaQuanti.tsx';
import NotFound from './pages/NotFound.tsx';
import DashboardGeobrain from './pages/DashboardGeobrain.tsx';
import ValidacaoFechamento from './pages/ValidacaoFechamento.tsx';

// v1/v2 do corretor aposentadas (v3.3): rotas antigas redirecionam p/ /corretor.
// O histórico da v1 é lido em modo somente-leitura dentro da própria /corretor
// (LegacyV1Panel). Componentes v1 preservados no repo, fora do grafo do bundle.
const CorretorCatalog = lazy(() => import('./features/corretor/pages/VerificationCatalog').then(m => ({ default: m.CatalogPage })));
const CorretorV3Page = lazy(() => import('./features/corretor/pages/CorretorV3Page.tsx'));
const CorretorProjectsPage = lazy(() => import('./features/corretor/pages/CorretorProjectsPage.tsx'));
function CorretorEntry() {
  const location = useLocation();
  const params = new URLSearchParams(location.search), id = params.get('study');
  return id ? <Navigate replace to={studyHref(id, 'revisao', params.get('carteira') ?? '', params.get('version') ?? undefined)} /> : <CorretorProjectsPage />;
}
function CorretorLegacyProject() { const { studyId } = useParams(); const location = useLocation(); return <Navigate replace to={studyId ? legacyStudyHref(studyId, new URLSearchParams(location.search)) : portfolioHref(location.search)} />; }
function CorretorLegacyAnalysis() { const location = useLocation(); const params = new URLSearchParams(location.search), id = params.get('study'); return id ? <Navigate replace to={studyHref(id, 'revisao', params.get('carteira') ?? '', params.get('version') ?? undefined)} /> : <Navigate replace to={`/corretor/novo${location.search}`} />; }
const CorretorReportPage = lazy(() => import('./features/corretor/pages/CorretorReportPage.tsx'));
const CorretorCalibrationPage = lazy(() => import('./features/corretor/pages/CorretorCalibrationPage.tsx'));
const AtualizadorVgvPage = lazy(() => import('./features/atualizador-vgv/AtualizadorVgvPage.tsx'));
const RelatorioApiExcelPage = lazy(() => import('./pages/RelatorioApiExcel.tsx'));
const RelatorioAeloPage = lazy(() => import('./pages/RelatorioAelo.tsx'));
const PanoramaSecoviFiergsPage = lazy(() => import('./features/panorama-secovi-fiergs/pages/PanoramaSecoviFiergsPage.tsx'));
const SpInstitutionalPage = lazy(() => import('./features/relatorios-institucionais/sp/SpInstitutionalPage'));
const FortalezaInstitutionalPage = lazy(() => import('./features/relatorios-institucionais/fortaleza/FortalezaInstitutionalPage'));
// Maceió: acesso somente por rota nesta fase da implantação; sem item em menu, busca ou início.
const MaceioInstitutionalPage = lazy(() => import('./features/relatorios-institucionais/maceio/MaceioInstitutionalPage'));
const Modelo03Page = lazy(() => import('./features/relatorios-institucionais/modelo-03/Modelo03Page'));
// Sinduscon-RJ: implantação somente por rota; sem menu, busca ou card no início.
const RioInstitutionalPage = lazy(() => import('./features/relatorios-institucionais/rio/RioInstitutionalPage'));
// Manaus permanece somente por rota durante a implantação mensal.
const ManausInstitutionalPage = lazy(() => import('./features/relatorios-institucionais/manaus/ManausInstitutionalPage'));
const Modelo02Page = lazy(() => import('./features/relatorios-institucionais/modelo-02/Modelo02Page'));
const Modelo01Page = lazy(() => import('./features/relatorios-institucionais/modelo-01/Modelo01Page'));
const EmpresasEmpregadosPage = lazy(() => import('./features/empresas-empregados/pages/EmpresasEmpregadosPage.tsx'));
const SindusconCuritibaPage = lazy(() => import('./features/sinduscon-curitiba/pages/SindusconCuritibaPage.tsx'));
const EstimativasPage = lazy(() => import('./features/estimativas-vendas/EstimativasPage.tsx'));
const SlideMakerPage = lazy(() => import('./features/slide-maker/pages/SlideMakerPage.tsx'));
const SlideMakerChatPage = lazy(() => import('./features/slide-maker/pages/SlideMakerChatPage.tsx'));

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full items-center justify-center p-8 text-sm text-destructive">
          <div className="space-y-1 text-center">
            <p className="font-semibold">Erro inesperado na página</p>
            <p className="text-xs text-muted-foreground font-mono">{(this.state.error as Error).message}</p>
            <button
              className="mt-2 text-xs underline text-muted-foreground"
              onClick={() => this.setState({ error: null })}
            >
              Tentar novamente
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 5 * 60 * 1000 },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner richColors closeButton />
      <BrowserRouter>
        <GeobrainAccessProvider><AppLayout>
          <PanoramaExportGate />
          <ErrorBoundary>
            <Suspense fallback={<div className="p-6"><BrainLoadingState variant="page" title="Carregando ferramenta Rebrain" /></div>}>
              <Routes>
                <Route path="/" element={<Navigate to="/inicio" replace />} />
                <Route path="/inicio" element={<Home />} />

                {/* Rebrain */}
                <Route path="/rebrain/secovi" element={<TestesArquitetura />} />
                <Route path="/rebrain/panorama-secovi-fiergs" element={<PanoramaSecoviFiergsPage />} />
                <Route path="/rebrain/estimativas-vendas" element={<EstimativasPage />} />
                <Route path="/rebrain/relatorios-institucionais/sp" element={<Suspense fallback={<div className="p-6"><BrainLoadingState variant="page" title="Carregando SP institucional" /></div>}><SpInstitutionalPage /></Suspense>} />
                <Route path="/rebrain/relatorios-institucionais/fortaleza" element={<FortalezaInstitutionalPage />} />
                <Route path="/rebrain/relatorios-institucionais/maceio" element={<MaceioInstitutionalPage />} />
                <Route path="/rebrain/relatorios-institucionais/modelo-03" element={<Modelo03Page />} />
                <Route path="/rebrain/relatorios-institucionais/rio-de-janeiro" element={<RioInstitutionalPage />} />
                <Route path="/rebrain/relatorios-institucionais/manaus" element={<ManausInstitutionalPage />} />
                <Route path="/rebrain/relatorios-institucionais/modelo-02" element={<Navigate to="/rebrain/relatorios-institucionais/institucionais-imprensa" replace />} />
                <Route path="/rebrain/relatorios-institucionais/institucionais-imprensa" element={<Modelo02Page />} />
                <Route path="/rebrain/relatorios-institucionais/modelo-01" element={<Modelo01Page />} />
                <Route
                  path="/rebrain/aelo"
                  element={(
                    <Suspense fallback={<div className="p-6"><BrainLoadingState variant="page" title="Carregando Relatório AELO" /></div>}>
                      <RelatorioAeloPage />
                    </Suspense>
                  )}
                />
                <Route
                  path="/rebrain/relatorio-api-excel"
                  element={(
                    <Suspense fallback={<div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">Carregando o Relatório API Excel...</div>}>
                      <RelatorioApiExcelPage />
                    </Suspense>
                  )}
                />
                <Route path="/rebrain/validacao-fechamento" element={<ValidacaoFechamento />} />
                <Route path="/rebrain/empresas-empregados" element={<EmpresasEmpregadosPage />} />
                <Route path="/rebrain/sinduscon-curitiba" element={<SindusconCuritibaPage />} />
                <Route path="/corretor" element={<CorretorEntry />} />
                <Route path="/corretor/projetos" element={<CorretorLegacyProject />} />
                <Route path="/corretor/projetos/:studyId" element={<CorretorLegacyProject />} />
                <Route path="/corretor/estudos/:studyId/:section" element={<CorretorProjectsPage />} />
                <Route path="/corretor/verificacoes" element={<CorretorCatalog />} />
                <Route path="/corretor/novo" element={<CorretorV3Page />} />
                <Route path="/corretor/analise" element={<CorretorLegacyAnalysis />} />
                <Route path="/corretor/calibracao" element={<CorretorCalibrationPage />} />
                <Route path="/corretor/:id/relatorio" element={<CorretorReportPage />} />
                <Route path="/atualizador-vgv" element={<AtualizadorVgvPage />} />
                <Route path="/slide-maker" element={<Suspense fallback={<div className="p-6"><BrainLoadingState variant="page" title="Carregando Slide Maker" /></div>}><SlideMakerPage /></Suspense>} />
                <Route path="/slide-maker/:jobId" element={<Suspense fallback={<div className="p-6"><BrainLoadingState variant="page" title="Carregando a conversa do Slide Maker" /></div>}><SlideMakerChatPage /></Suspense>} />
                {/* v1/v2 aposentadas → tudo cai no corretor v3 (histórico v1 = leitura lá dentro) */}
                <Route path="/auditoria" element={<Navigate to="/corretor" replace />} />
                <Route path="/auditoria/analise" element={<Navigate to="/corretor" replace />} />
                <Route path="/auditoria/v2" element={<Navigate to="/corretor" replace />} />

                {/* Dash Geobrain */}
                <Route path="/dash-geobrain" element={<DashboardGeobrain />} />

                {/* Área Quanti (em implementação) */}
                <Route path="/quanti" element={<AreaQuanti />} />

                {/* APIs */}
                <Route path="/apis/explorer" element={<ApiExplorer />} />

                {/* Legado (cascas informativas) */}
                <Route path="/assistente" element={<Assistente />} />
                <Route path="/mapa" element={<MapaLegado />} />

                {/* Redirects das rotas antigas (bookmarks/links) */}
                <Route path="/documentacao" element={<Navigate to="/apis/explorer" replace />} />
                <Route path="/testes-requisicao" element={<Navigate to="/apis/explorer" replace />} />
                <Route path="/relatorios-secovi" element={<Navigate to="/rebrain/secovi" replace />} />
                <Route path="/relatorios/secovi" element={<Navigate to="/rebrain/secovi" replace />} />
                <Route path="/relatorios/dashboard-geobrain" element={<Navigate to="/dash-geobrain" replace />} />
                <Route path="/dashboard-geobrain" element={<Navigate to="/dash-geobrain" replace />} />
                <Route path="/relatorios/corretor" element={<Navigate to="/corretor" replace />} />
                <Route path="/relatorios/corretor/analise" element={<Navigate to="/corretor" replace />} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </AppLayout></GeobrainAccessProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
