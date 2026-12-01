import { useState } from 'react';
import { Moon, Sun, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useMenuVisibility } from '@/components/layout/MenuVisibilityContext';
import { GeoApiScopeSelector } from '@/features/shared/geo-api-scope-engine';
import type { GeoScope } from '@/features/shared/geo-api-scope-engine';
import type { GeoLoadRequest } from '@/features/shared/geo-api-scope-engine/GeoApiScopeSelector';
import type { Granularity } from './types';

const BUILDING_TYPES = ['Vertical', 'Horizontal', 'Comercial'] as const;
export type BuildingType = typeof BUILDING_TYPES[number];

const GRANS: { value: Granularity; label: string }[] = [
  { value: 'year', label: 'Ano' },
  { value: 'quarter', label: 'Trimestre' },
  { value: 'month', label: 'Mês/Ano' },
];

interface Props {
  scope: GeoScope;
  onScopeChange: (next: GeoScope) => void;
  region: string;
  onRegionChange: (region: string) => void;
  onLoad: (request: GeoLoadRequest) => void;
  onClear: () => void;
  buildingType: BuildingType;
  onBuildingTypeChange: (v: BuildingType) => void;
  granularity: Granularity;
  onGranularityChange: (g: Granularity) => void;
  onOpenSidebar: () => void;
}

export function Header({
  scope,
  onScopeChange,
  region,
  onRegionChange,
  onLoad,
  onClear,
  buildingType,
  onBuildingTypeChange,
  granularity,
  onGranularityChange,
  onOpenSidebar,
}: Props) {
  const menu = useMenuVisibility();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const toggleDark = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    setDark(next);
  };

  return (
    <header className="dg-header flex flex-wrap items-end gap-3 border-b border-[hsl(var(--dg-border))] bg-[hsl(var(--dg-card))] px-4 py-3">
      <button
        type="button"
        onClick={onOpenSidebar}
        className="dg-chip"
        aria-label="Abrir filtros"
        data-active="false"
        style={{ alignSelf: 'flex-end' }}
      >
        ☰ Filtros
      </button>

      <GeoApiScopeSelector
        value={scope}
        onChange={onScopeChange}
        region={region}
        onRegionChange={onRegionChange}
        onLoad={onLoad}
        onClear={onClear}
        className="flex-none"
        cityContainerClassName="w-[180px] min-w-[180px] space-y-1.5"
      />

      <div className="dg-header-group">
        <label className="dg-header-label">Tipo empreendimento</label>
        <div className="dg-chip-group">
          {BUILDING_TYPES.map((bt) => (
            <button
              key={bt}
              type="button"
              className="dg-chip"
              data-active={bt === buildingType}
              onClick={() => onBuildingTypeChange(bt)}
            >
              {bt}
            </button>
          ))}
        </div>
      </div>

      <div className="dg-header-group">
        <label className="dg-header-label">Visualização</label>
        <div className="dg-chip-group">
          {GRANS.map((g) => (
            <button
              key={g.value}
              type="button"
              className="dg-chip"
              data-active={g.value === granularity}
              onClick={() => onGranularityChange(g.value)}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>
      <div className="dg-header-group ml-auto">
        <label className="dg-header-label">Tema</label>
        <button
          type="button"
          className="dg-chip"
          data-active={dark}
          onClick={toggleDark}
          title={dark ? 'Modo claro' : 'Modo escuro'}
          aria-label={dark ? 'Ativar modo claro' : 'Ativar modo escuro'}
        >
          {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
      </div>
      {menu && <div className="dg-header-group">
        <label className="dg-header-label">Menu</label>
        <button type="button" className="dg-chip" data-active={menu.hidden} aria-pressed={menu.hidden}
          title={menu.hidden ? 'Mostrar menu' : 'Ocultar menu'}
          aria-label={menu.hidden ? 'Mostrar menu' : 'Ocultar menu'} onClick={menu.toggle}>
          {menu.hidden ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
        </button>
      </div>}
    </header>
  );
}

export { BUILDING_TYPES };
