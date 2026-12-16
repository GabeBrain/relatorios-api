import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {renderHook,act,waitFor,cleanup} from '@testing-library/react';
import {useFortalezaMarket} from './useFortalezaMarket';
import {FORTALEZA_CITIES,prepareFortalezaBlueprint} from './model';
import {novemberSelection as selection,novemberIntro} from './__tests__/november-fixture';
import {monthlyMarketFixture} from './__tests__/monthly-market-fixture';
import {buildMonthlySlide} from './monthly-market';
import snapshot from '../shared/incc-di.json';
const api=vi.hoisted(()=>({core:vi.fn(),intro:vi.fn(),monthly:vi.fn(),index:vi.fn()}));
vi.mock('./api',()=>({collectFortalezaMarket:api.core}));
vi.mock('./intro-data',async original=>({...await original<typeof import('./intro-data')>(),fetchFortalezaIntro:api.intro}));
vi.mock('./monthly-launch-api',()=>({fetchMonthlyLaunches:api.monthly}));
vi.mock('../shared/incc-loader',()=>({loadReportIncc:api.index}));
const cities=[...FORTALEZA_CITIES],index={indices:{...snapshot.indices},source:snapshot.source,origin:'bundled' as const,retrievedAt:snapshot.retrievedAt,sha256:snapshot.sha256};
beforeEach(()=>{
 vi.clearAllMocks();api.core.mockResolvedValue({report:{metrics:{},issues:[],cities:[]},result:{collection:{failedCities:[]}}});api.intro.mockResolvedValue(novemberIntro());api.monthly.mockImplementation(async()=>({sources:[],issues:[],market:monthlyMarketFixture(selection)}));api.index.mockResolvedValue(index);
});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('a geração real do hook carrega e injeta o INCC antes de organizar a prévia',async()=>{
 const blueprint=await prepareFortalezaBlueprint(selection,cities,{yieldControl:async()=>{}});const model=await import('./model');vi.spyOn(model,'prepareFortalezaBlueprint').mockResolvedValue(blueprint);
 const {result}=renderHook(()=>useFortalezaMarket(selection,cities,'synthetic-only',true));await act(async()=>{await result.current.consult();});
 expect(api.index).toHaveBeenCalledWith('2026-11',expect.objectContaining({signal:expect.any(AbortSignal)}));expect(result.current.state?.phase).toBe('done');expect(result.current.state?.monthlyLaunches?.market?.incc).toBe(index);expect(buildMonthlySlide(16,result.current.state!.monthlyLaunches!.market!,selection,cities).status).toBe('ready');
});
it('cancelamento durante a atualização do índice impede as consultas seguintes e resultado tardio',async()=>{
 let finish!:(value:typeof index)=>void;api.index.mockReturnValueOnce(new Promise(resolve=>{finish=resolve;}));
 const {result}=renderHook(()=>useFortalezaMarket(selection,cities,'synthetic-only',true));let pending:Promise<void>;
 act(()=>{pending=result.current.consult();});await waitFor(()=>expect(api.index).toHaveBeenCalledOnce());act(()=>result.current.cancel());await act(async()=>{finish(index);await pending;});
 expect(result.current.state?.phase).toBe('cancelled');expect(api.monthly).not.toHaveBeenCalled();
});
