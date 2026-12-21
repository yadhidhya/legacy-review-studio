import React, { useState, useRef, useEffect } from 'react';
import { 
  FileCode, 
  Upload, 
  Check, 
  Copy, 
  Flame, 
  Eye, 
  Edit3, 
  AlertTriangle, 
  Bug, 
  ShieldAlert, 
  Sparkles,
  Info
} from 'lucide-react';
import { SupportedLanguage, SonarIssue, LlmFinding } from '../types';

interface CodeViewerProps {
  code: string;
  filename: string;
  language: SupportedLanguage;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  lineSaliency?: Record<number, number>;
  selectedLine?: number | null;
  sonarIssues?: SonarIssue[];
  llmFindings?: ReadonlyArray<{ title: string; lines: readonly number[] }>;
  onCodeChange: (newCode: string) => void;
  onLanguageChange: (lang: SupportedLanguage) => void;
  onFileUpload: (file: File) => void;
}

export const CodeViewer: React.FC<CodeViewerProps> = ({
  code,
  filename,
  language,
  analysisMode,
  lineSaliency = {},
  selectedLine,
  sonarIssues = [],
  llmFindings = [],
  onCodeChange,
  onLanguageChange,
  onFileUpload
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const codeContainerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  const lines = code.split('\n');

  // Scroll to selected line when it changes
  useEffect(() => {
    if (selectedLine && lineRefs.current[selectedLine]) {
      lineRefs.current[selectedLine]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }, [selectedLine]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  // Helper to colorize saliency weight (ONLY allowed in benchmark_demo mode!)
  const getSaliencyBg = (lineNum: number) => {
    if (!showHeatmap || analysisMode !== 'benchmark_demo') return '';
    const weight = lineSaliency[lineNum];
    if (weight === undefined) return '';

    if (weight > 0) {
      if (weight > 0.8) return 'bg-rose-100/90 border-l-4 border-rose-600';
      if (weight > 0.5) return 'bg-rose-50/80 border-l-4 border-rose-400';
      return 'bg-amber-50/70 border-l-4 border-amber-400';
    } else {
      if (weight < -0.6) return 'bg-emerald-100/90 border-l-4 border-emerald-600';
      return 'bg-emerald-50/80 border-l-4 border-emerald-400';
    }
  };

  // Map issues to lines (In live_fastapi mode, display real returned issues; in benchmark mode, display demo issues)
  const activeIssues = sonarIssues;
  const activeFindings = llmFindings;

  const getLineIssues = (lineNum: number) => {
    return activeIssues.filter(i => i.line === lineNum);
  };

  const getLineFindings = (lineNum: number) => {
    return activeFindings.filter(f => f.lines[0] === lineNum);
  };

  return (
    <div className="border border-slate-200 rounded-lg bg-white overflow-hidden shadow-xs">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50/80 gap-2">
        <div className="flex items-center gap-2">
          <FileCode className="w-4 h-4 text-indigo-600" />
          <span className="font-mono text-xs font-semibold text-slate-800">
            {filename}
          </span>
          <span className="text-slate-300">·</span>
          <select
            aria-label="Language"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
            className="text-xs font-medium bg-white border border-slate-300 rounded px-2 py-0.5 text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 cursor-pointer"
          >
            <option value="java">Java (.java)</option>
            <option value="python">Python (.py)</option>
            <option value="c">C (.c)</option>
            <option value="cpp">C++ (.cpp)</option>
            <option value="javascript">JavaScript (.js)</option>
            <option value="typescript">TypeScript (.ts)</option>
            <option value="go">Go (.go)</option>
            <option value="rust">Rust (.rs)</option>
          </select>
          <span className="text-slate-400 text-xs font-mono">
            {lines.length} lines
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          {/* Saliency Heatmap Toggle */}
          {analysisMode === 'benchmark_demo' ? (
            <button
              onClick={() => setShowHeatmap(!showHeatmap)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                showHeatmap
                  ? 'bg-rose-100 text-rose-800 border border-rose-200'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Toggle Benchmark Reference Saliency Overlay"
            >
              <Flame className={`w-3.5 h-3.5 ${showHeatmap ? 'text-rose-600' : 'text-slate-500'}`} />
              <span>XAI Saliency (Demo)</span>
            </button>
          ) : null}

          {/* Edit Mode Toggle */}
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
              isEditing
                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500" />
            <span>{isEditing ? 'Preview' : 'Edit / paste'}</span>
          </button>

          {/* File Upload */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".java,.py,.c,.cpp,.h,.ts,.tsx,.js,.jsx,.go,.rs,.txt"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded transition-colors"
            title="Upload Source File"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>Upload</span>
          </button>

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1 p-1 text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"
            title="Copy source code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Saliency Legend Banner (when active in benchmark demo mode) */}
      {showHeatmap && analysisMode === 'benchmark_demo' && (
        <div className="px-4 py-1.5 bg-slate-900 text-white text-xs flex flex-wrap items-center justify-between border-b border-slate-800 gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-amber-300 text-[11px]">
              BENCHMARK REFERENCE SALIENCY (TreeSHAP ground truth):
            </span>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="inline-block w-2.5 h-2.5 rounded-xs bg-rose-500"></span>
              <span className="text-rose-200">High Defect Contribution (φ &gt; 0.5)</span>
              <span className="text-slate-500">·</span>
              <span className="inline-block w-2.5 h-2.5 rounded-xs bg-amber-400"></span>
              <span className="text-amber-200">Moderate Risk</span>
              <span className="text-slate-500">·</span>
              <span className="inline-block w-2.5 h-2.5 rounded-xs bg-emerald-500"></span>
              <span className="text-emerald-200">Defensive Code (φ &lt; 0)</span>
            </div>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Empirical SE Reference</span>
        </div>
      )}

      {/* Code Area */}
      <div 
        ref={codeContainerRef}
        className="source-canvas max-h-[520px] overflow-auto font-mono text-xs leading-relaxed selection:bg-indigo-200 selection:text-slate-950"
      >
        {isEditing ? (
          <textarea
            aria-label="Source code"
            value={code}
            onChange={(e) => onCodeChange(e.target.value)}
            className="w-full h-96 p-4 font-mono text-xs leading-relaxed text-slate-900 bg-white focus:outline-none resize-y border-0"
            spellCheck="false"
          />
        ) : (
          <div className="py-2">
            {lines.map((lineText, idx) => {
              const lineNum = idx + 1;
              const lineIssues = getLineIssues(lineNum);
              const lineFindings = getLineFindings(lineNum);
              const isSelected = selectedLine === lineNum;
              const saliencyClass = getSaliencyBg(lineNum);

              return (
                <div
                  key={lineNum}
                  ref={(el) => {
                    lineRefs.current[lineNum] = el;
                  }}
                  className={`group flex items-start transition-colors ${
                    isSelected 
                      ? 'bg-indigo-50 border-l-4 border-indigo-600' 
                      : saliencyClass || 'hover:bg-slate-50'
                  }`}
                >
                  {/* Line Number */}
                  <div className="w-12 shrink-0 text-right pr-4 select-none text-slate-400 text-[11px] py-0.5">
                    {lineNum}
                  </div>

                  {/* Code Line Content */}
                  <div className="flex-1 overflow-x-auto pr-4 py-0.5 whitespace-pre font-mono text-slate-800">
                    {lineText.split(/(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|\b(?:class|public|private|static|boolean|return|int|def|import|from|if|else|for|while|const|let|function|package|void|new|try|catch|throw|true|false|null)\b)/g).map((part,i)=>i%2 ? <span className={part.startsWith('//') || part.startsWith('#') ? 'token-comment' : part.startsWith('"') ? 'token-string' : 'token-keyword'} key={i}>{part}</span> : part)}
                  </div>

                  {/* Inline Issue Badges (Benchmark Demo Only) */}
                  <div className="shrink-0 flex items-center gap-1.5 pr-3 py-0.5">
                    {lineIssues.map((issue) => (
                      <span 
                        key={issue.id} 
                        className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold border ${
                          issue.severity === 'BLOCKER' || issue.severity === 'CRITICAL'
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : 'bg-amber-100 text-amber-800 border-amber-300'
                        }`}
                        title={`[Benchmark Data] ${issue.ruleId}: ${issue.title}`}
                      >
                        <Bug className="w-2.5 h-2.5" />
                        <span>{analysisMode === 'benchmark_demo' ? 'Demo' : 'SonarQube'} · {issue.ruleId}</span>
                      </span>
                    ))}

                    {lineFindings.map((finding, index) => (
                      <span 
                        key={index} 
                        className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-indigo-100 text-indigo-800 border border-indigo-300"
                        title={finding.title}
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>{analysisMode === 'benchmark_demo' ? 'Demo' : 'Gemini'}: {finding.title}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
