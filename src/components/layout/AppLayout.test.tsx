import React from 'react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { useMenuVisibility } from './MenuVisibilityContext';

function DashboardMenuToggle() {
  const menu = useMenuVisibility();
  return <><button onClick={menu?.toggle}>{menu?.hidden ? 'Mostrar menu' : 'Ocultar menu'}</button><input aria-label="Filtro preservado" defaultValue="Curitiba" /></>;
}

vi.mock('./AuthBlock', () => ({ AuthBlock: () => null }));
vi.mock('./CommandPalette', () => ({ CommandPalette: () => null }));

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('marca do menu lateral', () => {
  it('oculta e restaura o menu no Dashboard sem remontar o conteúdo', () => {
    render(<MemoryRouter initialEntries={['/dash-geobrain']}><AppLayout><DashboardMenuToggle /></AppLayout></MemoryRouter>);
    const field = screen.getByLabelText('Filtro preservado');
    fireEvent.change(field, { target: { value: 'Londrina' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar menu' }));
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(field).toHaveValue('Londrina');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar menu' }));
    expect(screen.getByRole('complementary')).toBeVisible();
    expect(screen.getByLabelText('Filtro preservado')).toBe(field);
  });
  it('mantém Modelo 01 apenas por rota com menu móvel recolhido', () => {
    const media=vi.spyOn(window,'matchMedia').mockImplementation(() => ({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()} as unknown as MediaQueryList));
    try {render(<MemoryRouter initialEntries={['/rebrain/relatorios-institucionais/modelo-01']}><AppLayout><p>Modelo 01</p></AppLayout></MemoryRouter>);expect(screen.getByRole('button',{name:'Expandir menu'})).toHaveAttribute('aria-expanded','false');fireEvent.click(screen.getByRole('button',{name:'Expandir menu'}));expect(screen.getByRole('link',{name:/Modelo 01/})).toHaveAttribute('href','/rebrain/relatorios-institucionais/modelo-01');expect(screen.getByRole('complementary')).toHaveClass('fixed');} finally {media.mockRestore();}
  });
  it('disponibiliza Institucionais Imprensa com menu móvel recolhido', () => {
    const media=vi.spyOn(window,'matchMedia').mockImplementation(() => ({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()} as unknown as MediaQueryList));
    try {render(<MemoryRouter initialEntries={['/rebrain/relatorios-institucionais/institucionais-imprensa']}><AppLayout><p>Modelo 02</p></AppLayout></MemoryRouter>);expect(screen.getByRole('button',{name:'Expandir menu'})).toHaveAttribute('aria-expanded','false');fireEvent.click(screen.getByRole('button',{name:'Expandir menu'}));expect(screen.getByRole('link',{name:'Institucionais Imprensa'})).toHaveAttribute('href','/rebrain/relatorios-institucionais/institucionais-imprensa');expect(screen.getByRole('complementary')).toHaveClass('fixed');} finally {media.mockRestore();}
  });
  it('disponibiliza Modelo 03 no menu e preserva o menu sobreposto no celular', () => {
    const media=vi.spyOn(window,'matchMedia').mockImplementation(() => ({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()} as unknown as MediaQueryList));
    try {
      render(<MemoryRouter initialEntries={['/rebrain/relatorios-institucionais/modelo-03']}><AppLayout><p>Modelo 03</p></AppLayout></MemoryRouter>);
      expect(screen.getByRole('button',{name:'Expandir menu'})).toHaveAttribute('aria-expanded','false');
      fireEvent.click(screen.getByRole('button',{name:'Expandir menu'}));
      expect(screen.getByRole('link',{name:/Modelo 03/})).toHaveAttribute('href','/rebrain/relatorios-institucionais/modelo-03');
      expect(screen.getByRole('complementary')).toHaveClass('fixed');
      fireEvent.keyDown(window,{key:'Escape'});
      expect(screen.getByRole('complementary')).toHaveClass('w-14');
    } finally {media.mockRestore();}
  });
  it('recolhe em Estimativas no celular, abre em sobreposição e fecha com Escape', () => {
    const media=vi.spyOn(window,'matchMedia').mockImplementation(() => ({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()} as unknown as MediaQueryList));
    try {
      render(<MemoryRouter initialEntries={['/rebrain/estimativas-vendas']}><AppLayout><p>Conteúdo</p></AppLayout></MemoryRouter>);
      fireEvent.click(screen.getByRole('button',{name:'Expandir menu'}));
      expect(screen.getByRole('complementary')).toHaveClass('fixed');
      fireEvent.keyDown(window,{key:'Escape'});
      expect(screen.getByRole('button',{name:'Expandir menu'})).toHaveAttribute('aria-expanded','false');
      expect(screen.getByRole('complementary')).toHaveClass('w-14');
      expect(JSON.parse(localStorage.getItem('brain-sidebar-state')!).collapsed).toBe(false);
    } finally {media.mockRestore();}
  });
  it('mostra Estimativas como link direto antes do Banco Quanti', () => {
    render(<MemoryRouter><AppLayout><p>Conteúdo</p></AppLayout></MemoryRouter>);
    const estimates = screen.getByRole('link', { name: /Estimativas de Vendas/i });
    const quanti = screen.getByRole('link', { name: /Banco Quanti/i });
    expect(estimates).toHaveAttribute('href', '/rebrain/estimativas-vendas');
    expect(estimates.compareDocumentPosition(quanti) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText('Simulador de Vendas')).not.toBeInTheDocument();
  });
  it('mostra o Slide Maker como item próprio do Rebrain, logo depois do Atualizador VGV', () => {
    render(<MemoryRouter><AppLayout><p>Conteúdo</p></AppLayout></MemoryRouter>);
    const vgv = screen.getByRole('link', { name: /Atualizador VGV/i });
    const slideMaker = screen.getByRole('link', { name: /Slide Maker/i });
    expect(slideMaker).toHaveAttribute('href', '/slide-maker');
    expect(vgv.compareDocumentPosition(slideMaker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('link', { name: /Assistente de Projetos/i }).compareDocumentPosition(slideMaker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it('enquadra o símbolo do logo original ao recolher e restaura a marca ao expandir', () => {
    render(<MemoryRouter><AppLayout><p>Conteúdo</p></AppLayout></MemoryRouter>);
    expect(screen.getByAltText('Brain')).toBeInTheDocument();
    const originalLogo = screen.getByAltText('Brain').getAttribute('src');
    fireEvent.click(screen.getByRole('button', { name: 'Recolher menu' }));
    expect(screen.queryByAltText('Brain')).not.toBeInTheDocument();
    const expand = screen.getByRole('button', { name: 'Expandir menu' });
    expect(expand).toHaveAttribute('aria-expanded', 'false');
    const symbol = expand.querySelector('svg[data-brand="brain-symbol"]');
    expect(symbol).toHaveAttribute('viewBox', '650 248 142 100');
    expect(symbol?.querySelector('image')).toHaveAttribute('href', originalLogo);
    expect(symbol?.querySelector('image')).toHaveAttribute('clip-path', 'url(#brain-sidebar-symbol-crop)');
    expect(expand).toHaveClass('h-8', 'w-8', 'shrink-0');
    fireEvent.click(expand);
    expect(screen.getByAltText('Brain')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recolher menu' })).toHaveAttribute('aria-expanded', 'true');
  });
});
