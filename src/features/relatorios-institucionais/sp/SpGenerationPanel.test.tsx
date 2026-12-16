import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SpGenerationPanel } from './SpGenerationPanel';
import { createSpGeneration } from './generation';
import { buildSpTemporalPreview } from './temporal';
import { recordedInput } from './__tests__/recorded';
import snapshot from '../shared/incc-di.json';

afterEach(cleanup);
describe('SP recovery of an unavailable INCC base',()=>{
  it('offers retry when only monetary warnings remain',()=>{
    const state=createSpGeneration('3T2026').state;
    state.phase='observations';state.steps=state.steps.map(step=>({...step,status:'warning'}));
    state.report=buildSpTemporalPreview(recordedInput(),'3T2026');
    state.report.incc={indices:snapshot.indices,source:snapshot.source,origin:'bundled',retrievedAt:snapshot.retrievedAt,sha256:snapshot.sha256,issue:'Índice da base pendente.'};
    const retry=vi.fn();render(<SpGenerationPanel state={state} onRetry={retry} onCancel={()=>{}}/>);
    fireEvent.click(screen.getByRole('button',{name:'Repetir etapas pendentes'}));expect(retry).toHaveBeenCalledOnce();
  });
});
