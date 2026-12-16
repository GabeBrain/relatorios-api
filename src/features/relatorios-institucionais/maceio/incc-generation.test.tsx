import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {renderHook,act,waitFor,cleanup} from '@testing-library/react';
import {useMaceioMarket} from './useMaceioMarket';
import {monthlySelection} from './__tests__/market-fixture';
import {marketSlidesFixture} from './__tests__/market-slides-fixture';
import {bundledReportIncc} from '../shared/incc-loader';
const api=vi.hoisted(()=>({core:vi.fn(),intro:vi.fn(),slides:vi.fn(),index:vi.fn(),caged:vi.fn()}));
vi.mock('./api',()=>({collectMaceioMarket:api.core}));
vi.mock('./intro-data',async original=>({...await original<typeof import('./intro-data')>(),collectMaceioIntro:api.intro}));
vi.mock('./market-slides-data',async original=>({...await original<typeof import('./market-slides-data')>(),collectMaceioMarketSlides:api.slides}));
vi.mock('../shared/incc-loader',async original=>({...await original<typeof import('../shared/incc-loader')>(),loadReportIncc:api.index}));
vi.mock('./caged-api',()=>({collectMaceioCaged:api.caged}));
vi.mock('./caged',async original=>({...await original<typeof import('./caged')>(),cagedIssue:()=>null}));
const selection={...monthlySelection,position:11},index=bundledReportIncc();
beforeEach(()=>{vi.clearAllMocks();api.core.mockResolvedValue({report:{metrics:{},issues:[],cities:[]},result:{collection:{failedCities:[]}}});api.intro.mockImplementation(async()=>({cities:[],issues:[]}));api.slides.mockImplementation(async()=>marketSlidesFixture(selection));api.index.mockResolvedValue(index);api.caged.mockResolvedValue({});});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('Maceió injeta o INCC do fechamento no conjunto usado pela prévia e exportação',async()=>{
 const {result}=renderHook(()=>useMaceioMarket(selection,['Maceió'],'synthetic',true));
 await act(async()=>{await result.current.consult();});
 expect(result.current.state?.phase).toBe('done');expect(api.index).toHaveBeenCalledWith('2026-11',expect.objectContaining({signal:expect.any(AbortSignal)}));expect(api.index).toHaveBeenCalledOnce();expect(result.current.state?.intro?.slides?.incc).toBe(index);
});
it('cancelar a atualização do índice impede coleta seguinte e resultado tardio',async()=>{
 let finish!:(value:typeof index)=>void;api.index.mockReturnValueOnce(new Promise(resolve=>{finish=resolve;}));
 const {result}=renderHook(()=>useMaceioMarket(selection,['Maceió'],'synthetic',true));let pending:Promise<void>;
 act(()=>{pending=result.current.consult();});await waitFor(()=>expect(api.index).toHaveBeenCalledOnce());act(()=>result.current.cancel());await act(async()=>{finish(index);await pending;});
 expect(result.current.state?.phase).toBe('cancelled');expect(api.slides).not.toHaveBeenCalled();
});
