import {describe,expect,it} from 'vitest';
import {spVgvFromTicket} from './vgv-ticket';

// Transcribed from the management reference supplied 08/12/2026. This fixture
// proves the valuation formula only; it is not a source of product quantities.
const reference=[
  [666371,100056,76712,23344,66674417,51118652,15555765],
  [292644,224577,153357,71220,65721112,44879006,20842106],
  [505865,114988,93161,21827,58168405,47126889,11041515],
  [1389138,31931,24525,7406,44356565,34068609,10287956],
  [2466066,9554,7165,2389,23560795,17669363,5891432],
  [3778271,7121,4858,2263,26905068,18354841,8550227],
  [11649773,7047,4600,2447,82095950,53588956,28506995],
  [730636,495274,364378,130896,361865014,266227684,95637330],
];
describe('SP 78 reference uses row ticket times units',()=>{
  it.each(reference)('reproduces the three monetary cells for ticket %i',(ticket,qty,sold,stock,offeredVgv,soldVgv,stockVgv)=>{
    expect([qty,sold,stock].map(units=>Math.round(spVgvFromTicket(ticket,units)!/1000))).toEqual([offeredVgv,soldVgv,stockVgv]);
  });
  it('uses whole-real ticket before multiplication and recomputes the total',()=>{
    expect(spVgvFromTicket(730636.49,130896)).toBe(95637329856);
    expect(reference.slice(0,7).reduce((sum,row)=>sum+row[4],0)).not.toBe(reference[7][4]);
  });
  it('does not invent a ticket or overflow monetary precision',()=>{
    expect(spVgvFromTicket(null,10)).toBeNull();expect(spVgvFromTicket(null,0)).toBe(0);
    expect(spVgvFromTicket(100,1.5)).toBeNull();expect(spVgvFromTicket(Number.MAX_SAFE_INTEGER,10)).toBeNull();
  });
});
