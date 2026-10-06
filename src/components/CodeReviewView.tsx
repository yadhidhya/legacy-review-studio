import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, 
  Upload, 
  FileCode, 
  RotateCcw, 
  Sparkles, 
  Terminal, 
  Layers, 
  Cpu, 
  Check, 
  Copy, 
  Flame, 
  ArrowRight, 
  FolderOpen, 
  Info, 
  Server, 
  FlaskConical, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  CircleDot 
} from 'lucide-react';
import { BenchmarkCase, SupportedLanguage, LiveAnalysisResult } from '../types';
import { apiService } from '../services/api';
import { CodeViewer } from './CodeViewer';

interface CodeReviewViewProps {
  currentBenchmark: BenchmarkCase;
  currentCode: string;
  currentLanguage: SupportedLanguage;
  currentFilename: string;
  projectName: string;
  selectedLine: number | null;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  isBackendOnline: boolean;
  liveAnalysisResult: LiveAnalysisResult | null;
  onToggleAnalysisMode: (mode: 'live_fastapi' | 'benchmark_demo') => void;
  onCodeChange: (code: string) => void;
  onLanguageChange: (lang: SupportedLanguage) => void;
  onFilenameChange: (filename: string) => void;
  onProjectNameChange: (name: string) => void;
  onFileUpload: (file: File) => void;
  onStartAnalysis: () => void;
  onSelectBenchmark: (id: string) => void;
  onReset: () => void;
}

export const CodeReviewView: React.FC<CodeReviewViewProps> = ({
  currentBenchmark,
  currentCode,
  currentLanguage,
  currentFilename,
  projectName,
  selectedLine,
  analysisMode,
  isBackendOnline,
  liveAnalysisResult,
  onToggleAnalysisMode,
  onCodeChange,
  onLanguageChange,
  onFilenameChange,
  onProjectNameChange,
  onFileUpload,
  onStartAnalysis,
  onSelectBenchmark,
  onReset
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [sonarOnline, setSonarOnline] = useState<boolean | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (analysisMode === 'live_fastapi' && isBackendOnline) {
      apiService.getSonarQubeStatus().then((res: any) => {
        if (res.success && res.data) {
          setSonarOnline(res.data.is_online);
        }
      }).catch(() => {});
    }
  }, [analysisMode, isBackendOnline]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  const hasLiveSonar = !!liveAnalysisResult?.sonarqube;

  const processingStages = [
    { name: 'Code Input', status: 'READY', icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { name: 'FastAPI Backend', status: isBackendOnline ? 'ONLINE' : 'OFFLINE', icon: isBackendOnline ? CheckCircle2 : AlertCircle, color: isBackendOnline ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-700 bg-amber-50 border-amber-200' },
    { 
      name: 'SonarQube', 
      status: hasLiveSonar 
        ? `${liveAnalysisResult!.sonarqube!.qualityGateStatus}` 
        : sonarOnline === true 
          ? 'ONLINE (:9000)' 
          : 'IMPLEMENTED', 
      icon: CheckCircle2, 
      color: 'text-emerald-700 bg-emerald-50 border-emerald-200' 
    },
    { name: 'LLM Review', status: 'NOT IMPLEMENTED YET', icon: CircleDot, color: 'text-slate-600 bg-slate-100 border-slate-200' },
    { name: 'Defect Prediction', status: 'NOT IMPLEMENTED YET', icon: CircleDot, color: 'text-slate-600 bg-slate-100 border-slate-200' },
    { name: 'SHAP / XAI', status: 'NOT IMPLEMENTED YET', icon: CircleDot, color: 'text-slate-600 bg-slate-100 border-slate-200' }
  ];

  return (
    <div className="space-y-6">
      {/* Real Processing Stage Status Indicator Banner (Section 2) */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Analysis Pipeline Processing Stages
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            Mode: {analysisMode === 'live_fastapi' ? 'Live FastAPI (port 8000)' : 'Benchmark Demo Reference'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
          {processingStages.map((stage, idx) => {
            const Icon = stage.icon;
            return (
              <div 
                key={idx} 
                className={`p-2.5 rounded-md border flex flex-col justify-between space-y-1 ${stage.color}`}
              >
                <span className="font-semibold text-[11px] text-slate-800">
                  {stage.name}
                </span>
                <span className="flex items-center gap-1 font-mono text-[10px] font-bold">
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{stage.status}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Backend Engine Mode Indicator Banner */}
      <div className={`p-3 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        analysisMode === 'live_fastapi'
          ? isBackendOnline 
            ? 'bg-indigo-50/70 border-indigo-200 text-indigo-950'
            : 'bg-amber-50/70 border-amber-200 text-amber-950'
          : 'bg-amber-50/60 border-amber-200 text-amber-950'
      }`}>
        <div className="flex items-center gap-2.5">
          {analysisMode === 'live_fastapi' ? (
            <Server className={`w-4 h-4 shrink-0 ${isBackendOnline ? 'text-indigo-600' : 'text-amber-600'}`} />
          ) : (
            <FlaskConical className="w-4 h-4 shrink-0 text-amber-600" />
          )}

          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs">
                {analysisMode === 'live_fastapi' 
                  ? 'Active Engine: Python FastAPI Backend (POST /api/analyze)' 
                  : 'Active Engine: BENCHMARK / DEMONSTRATION DATA (Peer-Reviewed Ground Truth)'}
              </span>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-semibold ${
                analysisMode === 'live_fastapi'
                  ? isBackendOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  : 'bg-amber-100 text-amber-900 border border-amber-300'
              }`}>
                {analysisMode === 'live_fastapi' ? (isBackendOnline ? 'ONLINE' : 'STANDBY') : 'GROUND TRUTH DEMO'}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {analysisMode === 'live_fastapi'
                ? isBackendOnline 
                  ? 'Ready to transmit source code to FastAPI backend for ingestion and schema validation.'
                  : 'FastAPI server is offline on localhost:8000. Start it with `python3 backend/main.py`.'
                : 'Displaying Defect4J/PROMISE historical empirical defect cases for algorithmic demonstration.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onToggleAnalysisMode(analysisMode === 'live_fastapi' ? 'benchmark_demo' : 'live_fastapi')}
            className="px-2.5 py-1 text-[11px] font-semibold rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
          >
            Switch to {analysisMode === 'live_fastapi' ? 'Benchmark Demo' : 'Live FastAPI'}
          </button>
        </div>
      </div>

      {/* Target Metadata Configuration Panel */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Target Source Specification
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            {analysisMode === 'live_fastapi' ? 'Live Endpoint: POST /api/analyze' : 'Dataset: ' + currentBenchmark.benchmarkSource}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {/* Project / Legacy System Name */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Project / Legacy System Name
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => onProjectNameChange(e.target.value)}
              placeholder="e.g. Apache Commons Math / Core Banking Gateway"
              className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Filename */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Target Source File Name
            </label>
            <input
              type="text"
              value={currentFilename}
              onChange={(e) => onFilenameChange(e.target.value)}
              placeholder="e.g. BisectionSolver.java"
              className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Programming Language Selector */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Target Programming Language
            </label>
            <select
              value={currentLanguage}
              onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
              className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer font-medium"
            >
              <option value="java">Java (.java)</option>
              <option value="python">Python (.py)</option>
              <option value="cpp">C++ (.cpp / .c / .h)</option>
              <option value="typescript">TypeScript (.ts / .tsx)</option>
              <option value="go">Go (.go)</option>
            </select>
          </div>
        </div>

        {/* Drag and Drop Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/50'
              : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFileUpload(file);
            }}
            accept=".java,.py,.cpp,.c,.h,.ts,.tsx,.js,.go,.rs,.txt"
            className="hidden"
          />
          <div className="flex flex-col items-center justify-center space-y-1">
            <Upload className="w-6 h-6 text-slate-400 mb-1" />
            <p className="text-xs font-semibold text-slate-800">
              Drag & drop enterprise source file here, or click to browse
            </p>
            <p className="text-[11px] text-slate-500">
              Supported: Java, Python, C/C++, TypeScript, Go (UTF-8 format up to 2MB)
            </p>
          </div>
        </div>
      </div>

      {/* Code Editor & Preview Workspace */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCode className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Source Code Workspace
            </h3>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <span>Encoding: UTF-8</span>
            <span>·</span>
            <span>Tab size: 4 spaces</span>
          </div>
        </div>

        <CodeViewer
          code={currentCode}
          filename={currentFilename}
          language={currentLanguage}
          analysisMode={analysisMode}
          lineSaliency={analysisMode === 'benchmark_demo' ? currentBenchmark.xai.lineSaliency : undefined}
          selectedLine={selectedLine}
          sonarIssues={
            analysisMode === 'live_fastapi' 
              ? (liveAnalysisResult?.sonarqube?.issues || []) 
              : currentBenchmark.sonarqube.issues
          }
          llmFindings={
            analysisMode === 'live_fastapi' 
              ? (liveAnalysisResult?.llmReview?.findings || []) 
              : currentBenchmark.llmReview.findings
          }
          onCodeChange={onCodeChange}
          onLanguageChange={onLanguageChange}
          onFileUpload={onFileUpload}
        />
      </div>

      {/* Bottom Action Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-slate-800">
            {analysisMode === 'live_fastapi' ? 'FastAPI Action: ' : 'Benchmark Action: '}
          </span>
          {analysisMode === 'live_fastapi' 
            ? 'Transmits source code to FastAPI backend POST /api/analyze for validation.'
            : 'Pre-loaded benchmark ground truth inspection.'}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onReset}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
          >
            Reset Source
          </button>

          <button
            onClick={onStartAnalysis}
            className="inline-flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-md shadow-xs transition-colors active:scale-[0.98]"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>{analysisMode === 'live_fastapi' ? 'Run Live Analysis' : 'Inspect Benchmark Case'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
