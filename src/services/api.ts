import type { LiveAnalysisResult } from '../types';

/**
 * Centralized API Client Service for communicating with the Python FastAPI Backend.
 */

export interface BackendHealth {
  status: 'ok' | 'error';
  service: string;
  version: string;
  uptime_seconds: number;
  services_readiness: {
    api_server: string;
    sonarqube_scanner: string;
    static_analysis?: string;
    llm_engine: string;
    ml_defect_classifier: string;
    xai_shap_engine: string;
  };
}

export interface AnalyzePayload {
  source_code: string;
  filename: string;
  language: string;
  project_name?: string;
  include_gemini?: boolean;
}

export interface HourlyReviewLimit {
  scope: 'account' | 'workspace';
  retryAt: string;
}

type AnalysisSubmission =
  | { success: true; data: LiveAnalysisResult }
  | { success: false; error: string; limit?: HourlyReviewLimit };

const DEFAULT_API_URL = window.location.origin;

export interface Account {
  id: string;
  email: string;
  gemini_access?: 'configured' | 'unconfigured' | 'restricted';
}

async function accountRequest<T>(path: string, payload?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/auth/' + path, {
      method: payload ? 'POST' : 'GET',
      headers: payload ? { 'Content-Type': 'application/json' } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new Error('The website could not reach its sign-in service. Please try again.');
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && path === 'session') return null as T;
    if (response.status === 404 || response.status === 405) {
      throw new Error('This website is connected to a backend without account routes. Restart FastAPI with the current project and try again.');
    }
    throw new Error(typeof data?.detail === 'string' ? data.detail : 'Account service is unavailable.');
  }
  return data as T;
}

export const sessionApi = {
  get: () => accountRequest<Account | null>('session'),
  login: (email: string, password: string) => accountRequest<Account>('login', { email, password }),
  signup: (email: string, password: string) => accountRequest<{message: string}>('signup', { email, password }),
  google: () => accountRequest<{url: string}>('google', {}),
  logout: () => accountRequest<void>('logout', {}),
};

export class ApiService {
  async readHistory<T>(suffix: string, signal?: AbortSignal): Promise<T> {
    const response = await fetch(this.baseUrl + '/api/analyze/history' + suffix, {signal, cache:'no-store'});
    if (response.status === 401) throw new Error('Your session has expired. Sign in again.');
    if (!response.ok) throw new Error('Saved review history is unavailable.');
    return response.json();
  }
  private baseUrl: string;

  constructor() {
    this.baseUrl = (import.meta as any).env?.VITE_API_URL || DEFAULT_API_URL;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/+$/, '');
  }

  /**
   * Health check to detect whether the FastAPI backend is running locally.
   */
  async checkHealth(): Promise<{ online: boolean; data?: BackendHealth; error?: string }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const response = await fetch(`${this.baseUrl}/api/health`, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' }
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        return { online: false, error: `Backend returned status ${response.status}` };
      }

      const data: BackendHealth = await response.json();
      return { online: true, data };
    } catch (err: any) {
      return { 
        online: false, 
        error: err.name === 'AbortError' 
          ? 'Backend connection timed out (port 8000)' 
          : 'FastAPI backend is offline or unreachable on ' + this.baseUrl 
      };
    }
  }

  /**
   * Submits source code to the FastAPI POST /api/analyze endpoint.
   */
  async analyzeCode(payload: AnalyzePayload): Promise<AnalysisSubmission> {
    try {
      const response = await fetch(`${this.baseUrl}/api/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          source_code: payload.source_code,
          filename: payload.filename,
          language: payload.language,
          include_gemini: payload.include_gemini,
          time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          project_name: payload.project_name || 'Legacy Module'
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const detailMsg = errorData?.detail 
          ? (typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail))
          : `HTTP ${response.status} ${response.statusText}`;
        if (response.status === 429 && errorData?.code === 'hourly_review_limit'
          && (errorData.scope === 'account' || errorData.scope === 'workspace')
          && typeof errorData.retry_at === 'string' && Number.isFinite(Date.parse(errorData.retry_at))) {
          return { success: false, error: detailMsg, limit: { scope: errorData.scope, retryAt: errorData.retry_at } };
        }
        return { success: false, error: detailMsg };
      }

      const data = await response.json();
      return { success: true, data };
    } catch (err: any) {
      return { 
        success: false, 
        error: `Could not connect to FastAPI server at ${this.baseUrl}: ${err.message}. Make sure uvicorn is running.` 
      };
    }
  }

  /**
   * Fetches real-time status of local/remote SonarQube server and scanner detection.
   */
  async getSonarQubeStatus(): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const response = await fetch(`${this.baseUrl}/api/sonarqube/status`, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' }
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        return { success: false, error: `Backend returned status ${response.status}` };
      }

      const data = await response.json();
      return { success: true, data };
    } catch (err: any) {
      return {
        success: false,
        error: `Could not reach SonarQube status endpoint: ${err.message}`
      };
    }
  }
}

export const apiService = new ApiService();
