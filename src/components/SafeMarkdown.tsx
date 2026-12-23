import React from 'react';

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#172554]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={idx} className="italic text-[#64748B]">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

/**
 * Safe lightweight JSX renderer for headings, bold/italic spans, and bullet lists.
 * Never uses dangerouslySetInnerHTML.
 */
export function SafeMarkdown({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/);
  return (
    <div className="space-y-3 text-sm leading-relaxed text-[#334155]">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        if (!lines.length) return null;

        if (lines.length === 1 && lines[0].startsWith('### ')) {
          return (
            <h4 key={bIdx} className="text-base font-semibold text-[#172554] pt-0.5">
              {lines[0].slice(4)}
            </h4>
          );
        }

        if (lines.length === 1 && lines[0].startsWith('## ')) {
          return (
            <h3 key={bIdx} className="text-lg font-semibold text-[#172554] pt-0.5">
              {lines[0].slice(3)}
            </h3>
          );
        }

        const isList = lines.every((l) => l.startsWith('- ') || l.startsWith('* '));
        if (isList) {
          return (
            <ul key={bIdx} className="list-disc pl-5 space-y-1.5">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInlineFormatting(line.slice(2))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={bIdx}>
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInlineFormatting(line.replace(/^#{1,3}\s+/, ''))}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
