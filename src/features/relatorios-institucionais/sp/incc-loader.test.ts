import { describe, expect, it, vi } from 'vitest';
import { loadSpIncc } from './incc-loader';
import snapshot from '../shared/incc-di.json';

const signal=()=>new AbortController().signal;
const payload=(indices:Record<string,number>)=>({schema:'incc-di-v1',series:'INCC-DI',source:snapshot.source,retrievedAt:'2027-02-08T12:00:00Z',sha256:'a'.repeat(64),indices});
describe('INCC-DI automatic loading',()=>{
  it('uses a covered historical base without another network request',async()=>{
    const request=vi.fn();const value=await loadSpIncc('2026-10',{signal:signal(),fetch:request});
    expect(request).not.toHaveBeenCalled();expect(value.indices['2026-10']).toBe(1304.539);
  });
  it('loads a new published month and preserves the historical series and provenance',async()=>{
    const request=vi.fn<typeof fetch>(async()=>Response.json(payload({'2027-01':1400})));
    const value=await loadSpIncc('2027-01',{signal:signal(),fetch:request,endpoint:'https://example.test/incc'});
    expect(value.origin).toBe('official-live');expect(value.indices['2021-01']).toBe(852.809);expect(value.indices['2027-01']).toBe(1400);
    expect(value.sha256).toBe('a'.repeat(64));expect(value.issue).toBeUndefined();
    expect(request.mock.calls[0][1].headers).not.toHaveProperty('Authorization');
  });
  it('does not use an earlier base when the month is not published',async()=>{
    const value=await loadSpIncc('2027-01',{signal:signal(),fetch:vi.fn(async()=>Response.json(payload({'2026-12':1380})))});
    expect(value.indices['2027-01']).toBeUndefined();expect(value.issue).toContain('ainda não publicado');
  });
  it.each([null,0,-1,'1400',Infinity])('rejects invalid index %s without fabricating a replacement',async index=>{
    const value=await loadSpIncc('2027-01',{signal:signal(),fetch:vi.fn(async()=>Response.json(payload({'2027-01':index as number})))});
    expect(value.origin).toBe('bundled');expect(value.issue).toContain('Não foi possível atualizar');expect(value.indices['2027-01']).toBeUndefined();
  });
  it('keeps units available when the index service fails',async()=>{
    const value=await loadSpIncc('2027-01',{signal:signal(),fetch:vi.fn(async()=>new Response('',{status:503}))});
    expect(value.indices['2026-10']).toBe(1304.539);expect(value.issue).toBeTruthy();
  });
  it('honors cancellation before fetching',async()=>{
    const controller=new AbortController();controller.abort();const request=vi.fn();
    await expect(loadSpIncc('2027-01',{signal:controller.signal,fetch:request})).rejects.toMatchObject({name:'AbortError'});
    expect(request).not.toHaveBeenCalled();
  });
});
