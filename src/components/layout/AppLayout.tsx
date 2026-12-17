import { useEffect, useState } from 'react';
import { MenuVisibilityContext } from './MenuVisibilityContext';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Map,
  Building2,
  Bot,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Moon,
  Sun,
  BarChart2,
  ClipboardList,
  Database,
  Home,
  Plug,
  Presentation,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useGeobrainSession } from '@/features/shared/geobrain-session/context';
import { AuthBlock } from './AuthBlock';
import { CommandPalette } from './CommandPalette';
import brainLogo from '../../../assets/logoBrain.png';
import { cn } from '@/lib/utils';
import '../../styles/geobrain-tokens.css';

interface NavItem {
  type?: 'item';
  path: string;
  label: string;
  icon: React.ReactNode;
  standby?: boolean;
  standbyLabel?: string;
}

interface NavFolder {
  type: 'folder';
  id: string;
  label: string;
  icon: React.ReactNode;
  children: NavItem[];
}

type NavEntry = NavItem | NavFolder;

interface NavGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  items: NavEntry[];
}

const TOP_ITEMS: NavItem[] = [
  { path: '/inicio', label: 'Início', icon: <Home className="h-4 w-4" /> },
];

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'rebrain',
    label: 'Rebrain',
    icon: <BarChart2 className="h-4 w-4" />,
    items: [
      {
        type: 'folder',
        id: 'relatorios-automatizados',
        label: 'Relatórios Automatizados',
        icon: <BarChart2 className="h-4 w-4" />,
        children: [
          { path: '/rebrain/secovi', label: 'Base de Mercado — Excel', icon: <Building2 className="h-4 w-4" />, standbyLabel: '(antigo Relatório Secovi)' },
          { path: '/rebrain/sinduscon-curitiba', label: 'Sinduscon — Curitiba', icon: <Building2 className="h-4 w-4" /> },
          { path: '/rebrain/aelo', label: 'AELO', icon: <Building2 className="h-4 w-4" /> },
          { path: '/rebrain/relatorio-api-excel', label: 'Relatório API Excel', icon: <Building2 className="h-4 w-4" /> },
          { path: '/rebrain/panorama-secovi-fiergs', label: 'Panorama de Mercado', icon: <BarChart2 className="h-4 w-4" />, standbyLabel: '(Secovi/FIERGS)' },
          { path: '/rebrain/relatorios-institucionais/sp', label: 'SP Institucional', icon: <BarChart2 className="h-4 w-4" /> },
          { path: '/rebrain/relatorios-institucionais/fortaleza', label: 'Sinduscon — Fortaleza', icon: <BarChart2 className="h-4 w-4" /> },
          { path: '/rebrain/relatorios-institucionais/maceio', label: 'Sinduscon — Maceió', icon: <BarChart2 className="h-4 w-4" /> },
          { path: '/rebrain/relatorios-institucionais/rio-de-janeiro', label: 'Sinduscon — Rio de Janeiro', icon: <BarChart2 className="h-4 w-4" /> },
          { path: '/rebrain/relatorios-institucionais/modelo-01', label: 'Modelo 01 — Luxo e MCMV', icon: <BarChart2 className="h-4 w-4" /> },
          { path: '/rebrain/relatorios-institucionais/institucionais-imprensa', label: 'Institucionais Imprensa', icon: <BarChart2 className="h-4 w-4" /> },
          { path: '/rebrain/relatorios-institucionais/modelo-03', label: 'Modelo 03', icon: <BarChart2 className="h-4 w-4" />, standbyLabel: '(em implantação)' },
        ],
      },
      { path: '/rebrain/validacao-fechamento', label: 'Validação do Fechamento', icon: <ClipboardList className="h-4 w-4" /> },
      { path: '/corretor', label: 'Assistente de Projetos', icon: <ClipboardList className="h-4 w-4" /> },
      { path: '/atualizador-vgv', label: 'Atualizador VGV', icon: <TrendingUp className="h-4 w-4" /> },
      { path: '/slide-maker', label: 'Slide Maker', icon: <Presentation className="h-4 w-4" /> },
    ],
  },
  {
    id: 'empresas',
    label: 'Empresas',
    icon: <Building2 className="h-4 w-4" />,
    items: [
      { path: '/rebrain/empresas-empregados', label: 'Empresas e Empregados', icon: <Building2 className="h-4 w-4" /> },
    ],
  },
  {
    id: 'dash-geobrain',
    label: 'Dash Geobrain',
    icon: <BarChart2 className="h-4 w-4" />,
    items: [
      { path: '/dash-geobrain', label: 'Dashboard', icon: <BarChart2 className="h-4 w-4" /> },
    ],
  },
  {
    id: 'estimativas-vendas',
    label: 'Estimativas de Vendas',
    icon: <TrendingUp className="h-4 w-4" />,
    items: [
      { path: '/rebrain/estimativas-vendas', label: 'Estimativas de Vendas', icon: <TrendingUp className="h-4 w-4" />, standbyLabel: '(em implementação)' },
    ],
  },
  {
    id: 'quanti',
    label: 'Área Quanti',
    icon: <Database className="h-4 w-4" />,
    items: [
      { path: '/quanti', label: 'Banco Quanti', icon: <Database className="h-4 w-4" />, standbyLabel: '(em implementação)' },
    ],
  },
  {
    id: 'apis',
    label: 'APIs',
    icon: <Plug className="h-4 w-4" />,
    items: [
      { path: '/apis/explorer', label: 'Explorer', icon: <Plug className="h-4 w-4" /> },
    ],
  },
];

const LEGACY_ITEMS: NavItem[] = [
  { path: '/assistente', label: 'Assistente', icon: <Bot className="h-3.5 w-3.5" /> },
  { path: '/mapa', label: 'Mapa', icon: <Map className="h-3.5 w-3.5" /> },
];

const SIDEBAR_STATE_KEY = 'brain-sidebar-state';

function useDarkMode() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    setDark(next);
  }
  return { dark, toggle };
}

interface SidebarState {
  collapsed: boolean;
  openGroups: Record<string, boolean>;
  openFolders: Record<string, boolean>;
}

function loadSidebarState(): SidebarState {
  try {
    const raw = localStorage.getItem(SIDEBAR_STATE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* estado corrompido → default */ }
  return {
    collapsed: false,
    openGroups: Object.fromEntries(NAV_GROUPS.map((g) => [g.id, true])),
    openFolders: {},
  };
}

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [{ collapsed: savedCollapsed, openGroups, openFolders }, setSidebar] = useState<SidebarState>(loadSidebarState);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { dark, toggle } = useDarkMode();
  const location = useLocation();
  const [dashboardMenuHidden, setDashboardMenuHidden] = useState(false);
  const menuHidden = location.pathname === '/dash-geobrain' && dashboardMenuHidden;
  const session = useGeobrainSession();
  useEffect(() => {
    if (session.request) setDashboardMenuHidden(false);
  }, [session.request]);
  const [compact, setCompact] = useState(() => window.innerWidth < 768);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const responsiveMobile = (location.pathname.startsWith('/corretor') || location.pathname.startsWith('/slide-maker') || location.pathname.startsWith('/rebrain/estimativas-vendas') || ['/rebrain/relatorios-institucionais/fortaleza','/rebrain/relatorios-institucionais/maceio','/rebrain/relatorios-institucionais/modelo-03','/rebrain/relatorios-institucionais/modelo-02','/rebrain/relatorios-institucionais/modelo-01','/rebrain/relatorios-institucionais/institucionais-imprensa','/rebrain/relatorios-institucionais/rio-de-janeiro','/rebrain/relatorios-institucionais/manaus'].includes(location.pathname)) && compact;
  const collapsed = responsiveMobile ? !mobileMenuOpen : savedCollapsed;

  useEffect(() => {
    if (!window.matchMedia) return;
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setCompact(media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => { setMobileMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (session.request) { setMobileMenuOpen(true); setSidebar(s => ({ ...s, collapsed: false })); }
  }, [session.request]);

  useEffect(() => {
    localStorage.setItem(SIDEBAR_STATE_KEY, JSON.stringify({ collapsed: savedCollapsed, openGroups, openFolders }));
  }, [savedCollapsed, openGroups, openFolders]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileMenuOpen(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function setCollapsed(fn: (v: boolean) => boolean) {
    if (responsiveMobile) { setMobileMenuOpen(v => !v); return; }
    setSidebar((s) => ({ ...s, collapsed: fn(s.collapsed) }));
  }

  function toggleGroup(id: string) {
    setSidebar((s) => ({ ...s, openGroups: { ...s.openGroups, [id]: !s.openGroups[id] } }));
  }

  function toggleFolder(id: string) {
    setSidebar((s) => ({ ...s, openFolders: { ...s.openFolders, [id]: !s.openFolders[id] } }));
  }

  function isFolder(entry: NavEntry): entry is NavFolder {
    return entry.type === 'folder';
  }

  function isActiveItem(item: NavItem) {
    return location.pathname === item.path || location.pathname.startsWith(item.path + '/');
  }

  function isActiveEntry(entry: NavEntry): boolean {
    return isFolder(entry) ? entry.children.some(isActiveItem) : isActiveItem(entry);
  }

  function renderNavItem(item: NavItem) {
    const isActive = isActiveItem(item);
    return (
      <NavLink
        key={item.path}
        to={item.path}
        className={cn(
          'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
          isActive
            ? 'bg-primary/10 text-primary font-medium'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground',
          collapsed && 'justify-center px-0 py-2.5'
        )}
        title={collapsed ? item.label : undefined}
      >
        <span className="shrink-0">{item.icon}</span>
        {!collapsed && (
          <span className="min-w-0 flex-1">
            <span className="block truncate">{item.label}</span>
            {item.standbyLabel && (
              <span className="mt-0.5 block truncate text-[10px] leading-none text-muted-foreground font-normal">
                {item.standbyLabel}
              </span>
            )}
          </span>
        )}
      </NavLink>
    );
  }

  function renderNavEntry(entry: NavEntry) {
    if (!isFolder(entry)) return renderNavItem(entry);

    const hasActiveChild = entry.children.some(isActiveItem);
    const isOpen = (openFolders[entry.id] ?? false) || hasActiveChild;

    return (
      <div key={entry.id} className="space-y-0.5">
        <button
          type="button"
          onClick={() => !collapsed && toggleFolder(entry.id)}
          className={cn(
            'w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
            hasActiveChild
              ? 'text-primary font-medium'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            collapsed && 'justify-center px-0 py-2.5'
          )}
          title={collapsed ? entry.label : undefined}
        >
          <span className="shrink-0">{entry.icon}</span>
          {!collapsed && (
            <>
              <span className="flex-1 text-left truncate">{entry.label}</span>
              <ChevronDown
                className={cn('h-3.5 w-3.5 shrink-0 transition-transform', isOpen && 'rotate-180')}
              />
            </>
          )}
        </button>

        {!collapsed && isOpen && (
          <div className="ml-3 pl-2 border-l border-border space-y-0.5">
            {entry.children.map(renderNavItem)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      {responsiveMobile && mobileMenuOpen && <button type="button" aria-label="Fechar menu" className="fixed inset-0 z-40 bg-black/40" onClick={() => setMobileMenuOpen(false)} />}

      {/* Sidebar */}
      <aside
        hidden={menuHidden}
        style={menuHidden ? { display: 'none' } : undefined}
        className={cn(
          'flex flex-col h-full border-r border-border bg-card transition-all duration-200 shrink-0 print:hidden',
          collapsed ? 'w-14' : 'w-64',
          responsiveMobile && mobileMenuOpen && 'fixed inset-y-0 left-0 z-50 shadow-xl',
          session.action && 'z-[60]'
        )}
      >
        {/* Logo + collapse toggle */}
        <div className={cn('flex items-center gap-2 px-3 py-3 border-b border-border', collapsed ? 'justify-center px-2' : 'justify-between')}>
          {!collapsed && <div className="flex items-center gap-2 min-w-0">
            <img src={brainLogo} alt="Brain" className="h-7 w-auto shrink-0" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest truncate">Rebrain</span>
          </div>}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className={cn('shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', collapsed && 'flex h-8 w-8 items-center justify-center text-[color:var(--gb-verde-500)]')}
            title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <svg className="h-6 w-6 overflow-hidden" viewBox="650 248 142 100" aria-hidden="true" focusable="false" data-brand="brain-symbol">
                {/* Enquadramento do símbolo original: mantém pixels e cores do logo. */}
                <defs><clipPath id="brain-sidebar-symbol-crop"><path d="M650 248H792V348H660V303H650Z" /></clipPath></defs>
                <image href={brainLogo} width="1024" height="413" clipPath="url(#brain-sidebar-symbol-crop)" />
              </svg>
            ) : <ChevronLeft className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>

        {/* Busca global (Ctrl+K) */}
        <div className={cn('px-2 pt-2', collapsed && 'px-1')}>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className={cn(
              'w-full flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors',
              collapsed && 'justify-center px-0'
            )}
            title="Buscar (Ctrl+K)"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left text-xs">Buscar…</span>
                <kbd className="rounded border border-border bg-card px-1.5 text-[10px] font-medium">Ctrl K</kbd>
              </>
            )}
          </button>
        </div>

        {/* Nav */}
        <nav className="rebrain-sidebar-scroll flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {TOP_ITEMS.map(renderNavItem)}

          {NAV_GROUPS.map((group) => {
            if (group.id === 'apis') return null;

            if (group.id === 'rebrain') {
              return (
                <div key={group.id} className="mt-2 space-y-0.5">
                  {group.items.map(renderNavEntry)}
                </div>
              );
            }

            if (group.id === 'dash-geobrain') {
              return (
                <div key={group.id} className="mt-2">
                  {renderNavItem({
                    path: '/dash-geobrain',
                    label: 'Dashboard Geobrain',
                    icon: <BarChart2 className="h-4 w-4" />,
                  })}
                </div>
              );
            }

            if (group.id === 'empresas') {
              return (
                <div key={group.id} className="mt-2">
                  {renderNavItem({
                    path: '/rebrain/empresas-empregados',
                    label: 'Empresas e Empregados',
                    icon: <Building2 className="h-4 w-4" />,
                  })}
                </div>
              );
            }

            if (group.id === 'estimativas-vendas') {
              return <div key={group.id} className="mt-2">{group.items.map(renderNavEntry)}</div>;
            }

            if (group.id === 'quanti') {
              return (
                <div key={group.id} className="mt-2">
                  {renderNavItem({
                    path: '/quanti',
                    label: 'Banco Quanti',
                    icon: <Database className="h-4 w-4" />,
                    standbyLabel: '(em implementação)',
                  })}
                </div>
              );
            }

            const hasActiveChild = group.items.some(isActiveEntry);
            const isOpen = (openGroups[group.id] ?? true) || hasActiveChild;

            return (
              <div key={group.id} className="mt-2">
                <button
                  type="button"
                  onClick={() => !collapsed && toggleGroup(group.id)}
                  className={cn(
                    'w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
                    hasActiveChild
                      ? 'text-primary font-medium'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                    collapsed && 'justify-center px-0 py-2.5'
                  )}
                  title={collapsed ? group.label : undefined}
                >
                  <span className="shrink-0">{group.icon}</span>
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left truncate text-xs font-semibold uppercase tracking-wider">
                        {group.label}
                      </span>
                      <ChevronDown
                        className={cn('h-3.5 w-3.5 shrink-0 transition-transform', isOpen && 'rotate-180')}
                      />
                    </>
                  )}
                </button>

                {!collapsed && isOpen && (
                  <div className="mt-0.5 ml-3 pl-2 border-l border-border space-y-0.5">
                    {group.items.map(renderNavEntry)}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Auth block */}
        {!collapsed && (
          <div className="border-t border-border p-3">
            <AuthBlock />
          </div>
        )}

        {/* Footer: legado + dark mode */}
        <div className="flex items-center justify-between border-t border-border px-3 py-2">
          {!collapsed ? (
            <div className="flex items-center gap-2">
              {LEGACY_ITEMS.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] transition-colors',
                    isActiveItem(item)
                      ? 'text-primary'
                      : 'text-muted-foreground/70 hover:text-foreground'
                  )}
                  title={`${item.label} (legado)`}
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
            </div>
          ) : <span />}
          <button
            type="button"
            onClick={toggle}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            title={dark ? 'Modo claro' : 'Modo escuro'}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto min-w-0">
        <MenuVisibilityContext.Provider value={location.pathname === '/dash-geobrain' ? { hidden: menuHidden, toggle: () => setDashboardMenuHidden((value) => !value) } : null}>
          {children}
        </MenuVisibilityContext.Provider>
      </main>
    </div>
  );
}
