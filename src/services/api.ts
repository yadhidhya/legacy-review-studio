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
}

const DEFAULT_API_URL = 'http://localhost:8000';

export class ApiService {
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
  async analyzeCode(payload: AnalyzePayload): Promise<{ success: boolean; data?: any; error?: string }> {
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
          project_name: payload.project_name || 'Legacy Module'
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const detailMsg = errorData?.detail 
          ? (typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail))
          : `HTTP ${response.status} ${response.statusText}`;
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
