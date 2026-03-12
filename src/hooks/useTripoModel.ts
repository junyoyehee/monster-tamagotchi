import { useState, useCallback, useRef } from 'react';
import { tripoApi, PipelineStatus, PipelineResult, GenerateParams, EvolveParams } from '../services/tripoApi';

export type ModelStatus = 'idle' | 'generating' | 'rigging' | 'animating' | 'ready' | 'error';

export interface TripoModelState {
  modelUrl: string | null;
  pbrModelUrl: string | null;
  animations: Record<string, string>;
  status: ModelStatus;
  progress: number;
  currentStep: string;
  error: string | null;
  prompt: string;
}

export function useTripoModel() {
  const [state, setState] = useState<TripoModelState>({
    modelUrl: null,
    pbrModelUrl: null,
    animations: {},
    status: 'idle',
    progress: 0,
    currentStep: '',
    error: null,
    prompt: '',
  });

  const abortRef = useRef(false);

  const handleProgress = useCallback((ps: PipelineStatus) => {
    let status: ModelStatus = 'generating';
    if (ps.currentStep === 'rig') status = 'rigging';
    if (ps.currentStep === 'animate') status = 'animating';

    setState(prev => ({
      ...prev,
      status,
      progress: ps.overallProgress,
      currentStep: ps.currentStep,
    }));
  }, []);

  const handleResult = useCallback((result: PipelineResult) => {
    const modelUrl = result.model ? tripoApi.getModelUrl(result.model) : null;
    const pbrUrl = result.pbr_model ? tripoApi.getModelUrl(result.pbr_model) : null;

    const animations: Record<string, string> = {};
    for (const [key, path] of Object.entries(result.animations || {})) {
      if (path) animations[key] = tripoApi.getModelUrl(path);
    }

    setState({
      modelUrl,
      pbrModelUrl: pbrUrl,
      animations,
      status: 'ready',
      progress: 100,
      currentStep: 'complete',
      error: null,
      prompt: result.prompt || '',
    });
  }, []);

  const generate = useCallback(async (params: GenerateParams) => {
    abortRef.current = false;
    setState(prev => ({
      ...prev,
      status: 'generating',
      progress: 0,
      currentStep: 'generate',
      error: null,
    }));

    try {
      const { pipelineId } = await tripoApi.generateMonster(params);
      const result = await tripoApi.pollPipeline(pipelineId, handleProgress);
      if (!abortRef.current) handleResult(result);
    } catch (err: any) {
      if (!abortRef.current) {
        setState(prev => ({
          ...prev,
          status: 'error',
          error: err.message || 'Generation failed',
        }));
      }
    }
  }, [handleProgress, handleResult]);

  const evolve = useCallback(async (params: EvolveParams) => {
    abortRef.current = false;
    setState(prev => ({
      ...prev,
      status: 'generating',
      progress: 0,
      currentStep: 'generate',
      error: null,
    }));

    try {
      const { pipelineId } = await tripoApi.evolveMonster(params);
      const result = await tripoApi.pollPipeline(pipelineId, handleProgress);
      if (!abortRef.current) handleResult(result);
    } catch (err: any) {
      if (!abortRef.current) {
        setState(prev => ({
          ...prev,
          status: 'error',
          error: err.message || 'Evolution failed',
        }));
      }
    }
  }, [handleProgress, handleResult]);

  const abort = useCallback(() => {
    abortRef.current = true;
    setState(prev => ({ ...prev, status: prev.modelUrl ? 'ready' : 'idle' }));
  }, []);

  return { ...state, generate, evolve, abort };
}
