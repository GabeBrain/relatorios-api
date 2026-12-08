import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { createInccDiHandler, INCC_SOURCE, parseInccWorkbook } from '../../../../supabase/functions/incc-di/handler';

const rows=()=>[['INCC-DI'],['Mês','Índice','Variação'],[null,null,'No mês'],...Array.from({length:12},(_,i)=>[new Date(Date.UTC(2021,i,1)),850+i,0.5])];
beforeEach(()=>vi.stubGlobal('crypto',webcrypto));
afterEach(()=>vi.unstubAllGlobals());
describe('official INCC workbook service',()=>{
  it('reads column B rather than the monthly variation',()=>{
    const result=parseInccWorkbook(rows());expect(result['2021-01']).toBe(850);expect(result['2021-12']).toBe(861);
  });
  it('refuses another INCC series, duplicate months and historical gaps',()=>{
    const other=rows();other[0]=['INCC-M'];expect(()=>parseInccWorkbook(other)).toThrow();
    const duplicate=rows();duplicate.push(duplicate[3]);expect(()=>parseInccWorkbook(duplicate)).toThrow();
    const gap=rows();gap.splice(6,1);gap.push([new Date(Date.UTC(2022,0,1)),900,0.5]);expect(()=>parseInccWorkbook(gap)).toThrow();
  });
  it('discovers the current download link and caches the validated public series',async()=>{
    const request=vi.fn(async(url:string)=>url===INCC_SOURCE?new Response(`<a href="${INCC_SOURCE}incc-di-9/">DOWNLOAD</a>`):new Response(new Uint8Array([0x50,0x4b,1,2])));
    const handler=createInccDiHandler({fetch:request as typeof fetch,readWorkbook:()=>rows(),now:()=>Date.UTC(2027,1,8)});
    const result=await handler(new Request('https://example.test/incc'));
    expect(result.status).toBe(200);expect((await result.json()).indices['2021-12']).toBe(861);
    await handler(new Request('https://example.test/incc'));expect(request).toHaveBeenCalledTimes(2);
    expect(result.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });
  it('never follows a caller-supplied or foreign download URL',async()=>{
    const request=vi.fn<typeof fetch>(async()=>new Response('<a href="https://other.test/incc-di-9/">DOWNLOAD</a>'));
    const handler=createInccDiHandler({fetch:request as typeof fetch,readWorkbook:()=>rows()});
    const result=await handler(new Request('https://example.test/incc?url=https://other.test/secret'));
    expect(result.status).toBe(503);expect(request).toHaveBeenCalledTimes(1);expect(request.mock.calls[0][0]).toBe(INCC_SOURCE);
  });
  it('handles preflight without fetching the source',async()=>{
    const request=vi.fn();const handler=createInccDiHandler({fetch:request,readWorkbook:()=>rows()});
    expect((await handler(new Request('https://example.test/incc',{method:'OPTIONS'}))).status).toBe(200);
    expect(request).not.toHaveBeenCalled();
  });
});
