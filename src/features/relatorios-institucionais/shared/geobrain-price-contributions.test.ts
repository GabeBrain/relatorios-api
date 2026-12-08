import { describe, expect, it } from 'vitest';
import { geobrainPriceContributions, type GeobrainPricePlant } from './geobrain-price-contributions';

const plant = (patch: Partial<GeobrainPricePlant> = {}): GeobrainPricePlant => ({
  kind: 'Padrão', status: 'Ativo', stock: 15, quantity: 100, price: 200000, area: 40, ...patch,
});

describe('Geobrain price contribution diagnostic', () => {
  it('divides atomic values by atomic areas, using capacity of plants with positive offer', () => {
    const result = geobrainPriceContributions([plant(), plant({ stock: 16, quantity: 20, price: 700000, area: 70 })]);
    expect(result.contributions).toEqual({ ticketQuantity: 120, ticketValue: 34000000, meterQuantity: 120, meterValue: 34000000, privateArea: 5400 });
    expect(result.ticket).toBe(34000000 / 120);
    expect(result.meter).toBe(34000000 / 5400);
    expect(result.meter).not.toBe((5000 * 15 + 10000 * 16) / 31);
  });

  it('excludes sold out, future and nonstandard plants before summing', () => {
    const result = geobrainPriceContributions([plant(), plant({ stock: 0 }), plant({ status: 'Futuro' }), plant({ kind: 'Cobertura' })]);
    expect(result.population.excluded).toEqual({ nonStandard: 1, noOffer: 1, future: 1 });
    expect(result.meter).toBe(5000);
  });

  it('shows missing metadata instead of treating it as a complete comparison', () => {
    const result = geobrainPriceContributions([plant(), plant({ kind: null })]);
    expect(result.population.missing.kind).toBe(1);
    expect(result.ticket).toBeNull();
    expect(result.meter).toBeNull();
    const missingArea = geobrainPriceContributions([plant({ area: null })]);
    expect(missingArea.ticket).toBe(200000);
    expect(missingArea.meter).toBeNull();
  });

  it('does not create a price for empty populations or unsafe monetary sums', () => {
    expect(geobrainPriceContributions([]).meter).toBeNull();
    expect(geobrainPriceContributions([plant({ price: Number.MAX_SAFE_INTEGER })]).unsafe).toBe(true);
  });
});
