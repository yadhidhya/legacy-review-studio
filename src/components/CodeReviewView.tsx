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
  llmReadiness?: string;
  showReviewAnnotations: boolean;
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
  llmReadiness,
  showReviewAnnotations,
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
  return <div className="work-page"><div className="heading"><div><h1>Code review</h1><p>Inspect, edit, or upload a single source file.</p></div><button className="primary" onClick={onStartAnalysis}><Play size={15}/>{analysisMode==='live_fastapi'?'Run Analysis':'Inspect benchmark'}</button></div>
    <div className="source-meta"><label>Filename<input value={currentFilename} onChange={e=>onFilenameChange(e.target.value)}/></label><label>Project<input value={projectName} onChange={e=>onProjectNameChange(e.target.value)}/></label><button className="secondary" onClick={onReset}><RotateCcw size={14}/>Reset</button></div>
    <div className="editor-surface" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const file=e.dataTransfer.files[0];if(file)onFileUpload(file)}}><CodeViewer
          code={currentCode}
          filename={currentFilename}
          language={currentLanguage}
          analysisMode={analysisMode}
          lineSaliency={analysisMode === 'benchmark_demo' ? currentBenchmark.xai.lineSaliency : undefined}
          selectedLine={selectedLine}
          sonarIssues={
            analysisMode === 'live_fastapi' 
              ? (showReviewAnnotations ? liveAnalysisResult?.sonarqube?.issues || [] : []) 
              : currentBenchmark.sonarqube.issues
          }
          llmFindings={
            analysisMode === 'live_fastapi' 
              ? (showReviewAnnotations ? liveAnalysisResult?.llmReview?.findings : undefined) 
              : currentBenchmark.llmReview.findings
          }
          onCodeChange={onCodeChange}
          onLanguageChange={onLanguageChange}
          onFileUpload={onFileUpload}
        /></div></div>;
};
