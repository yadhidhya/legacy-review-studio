import { useState } from 'react';
import { FileCode2 } from 'lucide-react';

export function SourceExcerpt({ lines, start, end = start }: {
  lines?: string[];
  start: number;
  end?: number;
}) {
  const [open, setOpen] = useState(false);
  if (!lines || start < 1 || start > lines.length) return null;

  const range = end > start ? `lines ${start}–${end}` : `line ${start}`;
  const firstLine = Math.max(1, start - 2);
  const lastLine = Math.min(lines.length, end + 2, firstLine + 23);

  return <div className="space-y-2">
    <button type="button" className="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
      <FileCode2 size={14} aria-hidden="true" /> {open ? 'Hide' : 'Inspect'} {range}
    </button>
    {open && <>
      <div className="line-inspector" aria-label="Submitted source">
        {lines.slice(firstLine - 1, lastLine).map((line, index) => {
          const lineNumber = firstLine + index;
          return <pre key={lineNumber} className={lineNumber >= start && lineNumber <= end ? 'highlight' : ''}>
            <i>{lineNumber}</i>{line || ' '}
          </pre>;
        })}
      </div>
      {lastLine < end && <p>Showing lines {firstLine}–{lastLine} of the source excerpt.</p>}
    </>}
  </div>;
}
