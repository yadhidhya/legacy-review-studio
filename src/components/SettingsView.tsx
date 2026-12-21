import React, { useState } from 'react';
import { 
  Settings, 
  Sliders, 
  Cpu, 
  ShieldCheck, 
  Sparkles, 
  Network, 
  RotateCcw, 
  Save, 
  Check, 
  Server, 
  Activity, 
  AlertCircle,
  Layers,
  CheckCircle2,
  Clock,
  CircleDot
} from 'lucide-react';
import { AppSettings } from '../types';
import { apiService, BackendHealth } from '../services/api';

interface SettingsViewProps {
  settings: AppSettings;
  sonarReadiness?: string;
  onUpdateSettings: (newSettings: AppSettings) => void;
  onResetSettings: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  sonarReadiness,
  onUpdateSettings,
  onResetSettings
}) => {
  const [apiUrl, setApiUrl] = useState<string>(apiService.getBaseUrl());
  const [testingConnection, setTestingConnection] = useState<boolean>(false);
  const [testingSonar, setTestingSonar] = useState<boolean>(false);
  const [sonarStatusData, setSonarStatusData] = useState<any>(null);
  const [healthStatus, setHealthStatus] = useState<{
    tested: boolean;
    online: boolean;
    data?: BackendHealth;
    error?: string;
  }>({
    tested: false,
    online: false
  });

  const handleTestConnection = async () => {
    setTestingConnection(true);
    apiService.setBaseUrl(apiUrl);
    const result = await apiService.checkHealth();
    setHealthStatus({
      tested: true,
      online: result.online,
      data: result.data,
      error: result.error
    });
    setTestingConnection(false);
  };

  const handleTestSonar = async () => {
    setTestingSonar(true);
    const res = await apiService.getSonarQubeStatus();
    if (res.success && res.data) {
      setSonarStatusData(res.data);
    } else {
      setSonarStatusData({
        server_url: 'http://localhost:9000',
        is_online: false,
        status_message: res.error || 'Cannot reach FastAPI SonarQube status endpoint.'
      });
    }
    setTestingSonar(false);
  };

  const roadmapSteps = [
    { phase: 'PHASE 1', title: 'Frontend UI & Code Inspection Workspace', status: 'IMPLEMENTED', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { phase: 'PHASE 2', title: 'FastAPI Backend Architecture & Request Validation', status: 'IMPLEMENTED', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { phase: 'PHASE 3', title: 'Multi-language Static Analysis', status: 'IMPLEMENTED', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { phase: 'PHASE 4', title: 'Gemini code review', status: 'IMPLEMENTED', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { phase: 'PHASE 5', title: 'Language-aware ML defect prediction', status: 'IMPLEMENTED FOR JAVA', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { phase: 'PHASE 6', title: 'Linear SHAP feature explanations', status: 'IMPLEMENTED', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { phase: 'PHASE 7', title: 'Persistent Database & Full Integration', status: 'IMPLEMENTED', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 }
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Settings Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Pipeline Settings & Implementation Profiles
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Configure FastAPI backend endpoints, view developmental roadmap milestones, and inspect subsystem target parameters.
          </p>
        </div>

        <button
          onClick={onResetSettings}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </button>
      </section>

      {/* Backend Integration Card */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-xs sm:text-sm">
              Python FastAPI Backend Communication
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Default Port: 8000
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
          <div className="sm:col-span-8 space-y-1">
            <label className="font-semibold text-slate-700 block">
              FastAPI Base Service URL:
            </label>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="http://localhost:8000"
              className="w-full px-3 py-1.5 border border-slate-300 rounded font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="sm:col-span-4">
            <button
              onClick={handleTestConnection}
              disabled={testingConnection}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded transition-colors disabled:opacity-50"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{testingConnection ? 'Testing...' : 'Test GET /api/health'}</span>
            </button>
          </div>
        </div>

        {/* Live Health Status Results */}
        {healthStatus.tested && (
          <div className={`p-3.5 rounded-lg border text-xs space-y-2 ${
            healthStatus.online 
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : 'bg-amber-50/70 border-amber-200 text-amber-950'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center gap-1.5">
                {healthStatus.online ? <Check className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-amber-600" />}
                {healthStatus.online ? 'FastAPI Backend Online & Operational' : 'FastAPI Backend Unreachable'}
              </span>
              {healthStatus.data && (
                <span className="font-mono text-[11px] text-emerald-800">
                  v{healthStatus.data.version} · Uptime: {healthStatus.data.uptime_seconds}s
                </span>
              )}
            </div>

            {healthStatus.online && healthStatus.data ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[10px]">
                <div className="bg-white/80 p-1.5 rounded border border-emerald-100">
                  <span className="text-slate-500 block">API Server</span>
                  <span className="font-bold text-emerald-700">{healthStatus.data.services_readiness.api_server}</span>
                </div>
                <div className="bg-white/80 p-1.5 rounded border border-emerald-100">
                  <span className="text-slate-500 block">Static analysis</span>
                  <span className="font-bold text-slate-700">{healthStatus.data.services_readiness.static_analysis ?? 'unavailable'}</span>
                </div>
                <div className="bg-white/80 p-1.5 rounded border border-emerald-100">
                  <span className="text-slate-500 block">LLM Engine</span>
                  <span className="font-bold text-amber-700">{healthStatus.data.services_readiness.llm_engine}</span>
                </div>
                <div className="bg-white/80 p-1.5 rounded border border-emerald-100">
                  <span className="text-slate-500 block">ML / XAI</span>
                  <span className="font-bold text-slate-600">{healthStatus.data.services_readiness.ml_defect_classifier} / {healthStatus.data.services_readiness.xai_shap_engine}</span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] leading-relaxed">
                {healthStatus.error}. To start the backend, run: <code className="bg-white/80 px-1 py-0.5 rounded font-mono">python3 backend/main.py</code>.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Local SonarQube Server Integration Card */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-xs sm:text-sm">
              {sonarReadiness === 'disabled' ? 'Static analysis on this server' : 'Local SonarQube Server Integration'}
            </h3>
          </div>
          {sonarReadiness !== 'disabled' && <span className="text-[11px] font-mono text-slate-500">
            Default Port: 9000
          </span>}
        </div>

        {sonarReadiness === 'disabled' ? <p className="text-sm">
          Java reviews use PMD. SonarQube is disabled on this server. Findings in Benchmark Demo are stored examples.
        </p> : <>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
          <div className="sm:col-span-8 space-y-1">
            <label className="font-semibold text-slate-700 block">
              Target SonarQube Instance:
            </label>
            <div className="px-3 py-1.5 border border-slate-200 rounded bg-slate-50 font-mono text-slate-900">
              http://localhost:9000
            </div>
            <p className="text-[10px] text-slate-500">
              Configured via <code className="bg-white px-1 py-0.2 rounded border border-slate-200 font-mono">SONARQUBE_URL</code> and <code className="bg-white px-1 py-0.2 rounded border border-slate-200 font-mono">SONARQUBE_TOKEN</code> in backend environment.
            </p>
          </div>

          <div className="sm:col-span-4">
            <button
              onClick={handleTestSonar}
              disabled={testingSonar}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded transition-colors disabled:opacity-50"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{testingSonar ? 'Querying...' : 'Test GET /api/sonarqube/status'}</span>
            </button>
          </div>
        </div>

        {sonarStatusData && (
          <div className={`p-3.5 rounded-lg border text-xs space-y-2 ${
            sonarStatusData.is_online 
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950' 
              : 'bg-amber-50/70 border-amber-200 text-amber-950'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center gap-1.5">
                {sonarStatusData.is_online ? <Check className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-amber-600" />}
                {sonarStatusData.is_online ? 'SonarQube Server Reachable & Online' : 'SonarQube Server Offline on Port 9000'}
              </span>
              {sonarStatusData.server_version && (
                <span className="font-mono text-[11px] text-emerald-800">
                  Version: v{sonarStatusData.server_version}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono text-[10px]">
              <div className="bg-white/80 p-2 rounded border border-slate-200">
                <span className="text-slate-500 block">Server Host</span>
                <span className="font-bold text-slate-800">{sonarStatusData.server_url}</span>
              </div>
              <div className="bg-white/80 p-2 rounded border border-slate-200">
                <span className="text-slate-500 block">Scanner Detected</span>
                <span className="font-bold text-slate-800">{sonarStatusData.scanner_type || 'None'}</span>
              </div>
              <div className="bg-white/80 p-2 rounded border border-slate-200">
                <span className="text-slate-500 block">Token Auth</span>
                <span className="font-bold text-slate-800">{sonarStatusData.auth_configured ? 'Configured' : 'Anonymous / Default'}</span>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed">
              {sonarStatusData.status_message}
            </p>
          </div>
        )}</>}
      </section>

      {/* Development Roadmap (Section 13) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Project Development Roadmap
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Milestone Verification
          </span>
        </div>

        <div className="space-y-2 text-xs">
          {roadmapSteps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div 
                key={idx}
                data-phase-state={step.status}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50/50 gap-2"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-slate-500 w-16 shrink-0">
                    {step.phase}
                  </span>
                  <span className="text-slate-900 font-medium">
                    {step.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${step.badge}`}>
                    <Icon className="w-3 h-3" />
                    <span>{step.status}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Target Subsystem Architecture Configurations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        {/* ML Defect Classifier Card */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-600" />
              <h3 className="font-bold text-slate-900">
                ML Defect Classifier
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">
              LANGUAGE-AWARE TARGET
            </span>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-slate-700">Java release-trained classifier</p>
            <p className="text-xs text-slate-600">
              Java uses the LINE-DP file-level dataset with evaluation on held-out projects. Other review languages need their own compatible labeled data before the app can show an ML score. Set <code>ML_DECISION_THRESHOLD</code> on the FastAPI server to change the classification threshold.
            </p>
          </div>
        </div>

        {/* LLM Review Engine Card */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h3 className="font-bold text-slate-900">
                Gemini code review
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-bold">
              SERVER CONFIGURED MODEL
            </span>
          </div>

          <div className="space-y-2">
            <span className="font-semibold text-slate-700 block">Gemini model configuration</span>
            <p className="text-xs text-slate-600">
              Set <code>GEMINI_MODEL</code> and <code>GEMINI_API_KEY</code> on the FastAPI server.
              The completed review shows the model that reviewed the file.
            </p>
          </div>
        </div>

        {/* SonarQube Target */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <h3 className="font-bold text-slate-900">
                SonarQube Static Rules Target
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-bold">
              PHASE 3 IMPLEMENTED
            </span>
          </div>

          <div className="space-y-2">
            <label className="font-semibold text-slate-700 block">
              Target Quality Profile:
            </label>
            <select
              value={settings.staticRuleProfile}
              onChange={(e) => onUpdateSettings({ ...settings, staticRuleProfile: e.target.value })}
              className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-none"
            >
              <option value="SonarWay Strict Academic (2026.1)">SonarWay Strict Academic (2026.1, ISO 5055)</option>
              <option value="OWASP Top 10 + CWE Enterprise Security">OWASP Top 10 + CWE Enterprise Security</option>
              <option value="Legacy Refactoring Relaxed Profile">Legacy Refactoring Relaxed Profile</option>
            </select>
            <span className="text-[11px] text-slate-500 block leading-snug">
              The live scanner and Web API integration are implemented. This selector records the intended quality-profile target.
            </span>
          </div>
        </div>

        {/* XAI Explainer Target */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Network className="w-4 h-4 text-indigo-600" />
              <h3 className="font-bold text-slate-900">
                Explainable AI (XAI) Target
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">
              PHASE 6 IMPLEMENTED
            </span>
          </div>

          <div className="space-y-2">
            <p>SHAP LinearExplainer uses the Java model’s training feature averages to explain each live prediction.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
