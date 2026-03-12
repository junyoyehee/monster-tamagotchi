/**
 * Frontend API client for the Monster Tamagotchi backend.
 * All Tripo3D API calls go through our backend proxy (never direct).
 */

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000';

// ── Types ────────────────────────────────────────

export interface GenerateParams {
  mode: 'text' | 'image' | 'random';
  prompt?: string;
  stage: number;
  stats?: {
    hunger: number;
    happiness: number;
    energy: number;
    cleanliness: number;
  };
  imageToken?: string;
}

export interface EvolveParams {
  basePrompt: string;
  targetStage: number;
  stats?: GenerateParams['stats'];
}

export interface PipelineStep {
  step: string;
  taskId: string | null;
  status: string;
  progress: number;
}

export interface PipelineStatus {
  pipelineId: string;
  status: 'RUNNING' | 'SUCCESS' | 'FAILED';
  currentStep: string;
  overallProgress: number;
  steps: PipelineStep[];
  result: PipelineResult | null;
  error: string | null;
}

export interface PipelineResult {
  model?: string;
  pbr_model?: string;
  base_model?: string;
  animations: Record<string, string>;
  prompt?: string;
}

// ── API Client ───────────────────────────────────

async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `API error: ${res.status}`);
  }

  return res.json();
}

export const tripoApi = {
  /** Health check */
  async health(): Promise<{ status: string }> {
    return apiRequest('/api/health');
  },

  /** Start monster generation pipeline */
  async generateMonster(params: GenerateParams): Promise<{ pipelineId: string }> {
    return apiRequest('/api/monster/generate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  /** Start evolution pipeline */
  async evolveMonster(params: EvolveParams): Promise<{ pipelineId: string }> {
    return apiRequest('/api/monster/evolve', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  /** Get pipeline status */
  async getPipelineStatus(pipelineId: string): Promise<PipelineStatus> {
    return apiRequest(`/api/pipeline/${pipelineId}`);
  },

  /** Upload image for image-to-model generation */
  async uploadImage(file: File): Promise<{ fileToken: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE}/api/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || 'Upload failed');
    }

    return res.json();
  },

  /** Get full model URL from relative path */
  getModelUrl(relativePath: string): string {
    if (relativePath.startsWith('http')) return relativePath;
    return `${API_BASE}${relativePath}`;
  },

  /**
   * Stream pipeline progress via SSE (Server-Sent Events).
   * Falls back to polling if SSE is not available.
   */
  async pollPipeline(
    pipelineId: string,
    onProgress?: (status: PipelineStatus) => void,
    intervalMs = 2000,
    timeoutMs = 600000,
  ): Promise<PipelineResult> {
    // Try SSE first
    try {
      return await this._streamPipeline(pipelineId, onProgress, timeoutMs);
    } catch {
      // Fallback to polling
      return this._pollPipeline(pipelineId, onProgress, intervalMs, timeoutMs);
    }
  },

  /** SSE-based pipeline streaming */
  _streamPipeline(
    pipelineId: string,
    onProgress?: (status: PipelineStatus) => void,
    timeoutMs = 600000,
  ): Promise<PipelineResult> {
    return new Promise((resolve, reject) => {
      const url = `${API_BASE}/api/pipeline/${pipelineId}/stream`;
      const eventSource = new EventSource(url);
      const timer = setTimeout(() => {
        eventSource.close();
        reject(new Error('Pipeline timed out'));
      }, timeoutMs);

      eventSource.addEventListener('progress', (e: MessageEvent) => {
        try {
          const status = JSON.parse(e.data) as PipelineStatus;
          onProgress?.(status);
        } catch { /* ignore parse errors */ }
      });

      eventSource.addEventListener('done', (e: MessageEvent) => {
        clearTimeout(timer);
        eventSource.close();
        try {
          const status = JSON.parse(e.data) as PipelineStatus;
          if (status.status === 'SUCCESS' && status.result) {
            resolve(status.result);
          } else {
            reject(new Error(status.error || 'Pipeline failed'));
          }
        } catch {
          reject(new Error('Failed to parse final status'));
        }
      });

      eventSource.onerror = () => {
        clearTimeout(timer);
        eventSource.close();
        reject(new Error('SSE connection failed'));
      };
    });
  },

  /** Polling fallback */
  async _pollPipeline(
    pipelineId: string,
    onProgress?: (status: PipelineStatus) => void,
    intervalMs = 2000,
    timeoutMs = 600000,
  ): Promise<PipelineResult> {
    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      const status = await this.getPipelineStatus(pipelineId);
      onProgress?.(status);

      if (status.status === 'SUCCESS' && status.result) {
        return status.result;
      }

      if (status.status === 'FAILED') {
        throw new Error(status.error || 'Pipeline failed');
      }

      await new Promise(r => setTimeout(r, intervalMs));
    }

    throw new Error('Pipeline timed out');
  },
};
