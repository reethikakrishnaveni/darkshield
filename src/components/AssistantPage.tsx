import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeOrganizationRiskScore, getRiskBand } from '../lib/riskEngine';
import { buildDemoAssistantResponse } from '../lib/demoAssistant';

const SUGGESTED_QUESTIONS = [
  'What does this threat mean?',
  'Why is this threat important?',
  'How could this affect my organization?',
  'What preventive actions should be prioritized?',
  "Summarize my organization's security status.",
];

/**
 * Safe lightweight JSX renderer for headings, bold segments, and bullet lists.
 * Never uses dangerouslySetInnerHTML.
 */
function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#172554]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMessage({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/);
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[#334155]">
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        if (!lines.length) return null;

        if (lines.length === 1 && lines[0].startsWith('### ')) {
          return (
            <h4 key={bIdx} className="text-sm font-semibold text-[#172554] pt-0.5">
              {lines[0].slice(4)}
            </h4>
          );
        }

        const isList = lines.every((l) => l.startsWith('- ') || l.startsWith('* '));
        if (isList) {
          return (
            <ul key={bIdx} className="list-disc pl-5 space-y-1">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInlineBold(line.slice(2))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={bIdx}>
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInlineBold(line.replace(/^###\s+/, ''))}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export function AssistantPage() {
  const {
    orgThreats,
    threats,
    selectedOrganization,
    timeMachineThreatId,
    assistantMessages,
    setAssistantMessages,
  } = useApp();

  const [input, setInput] = useState('');
  const [focusedThreatId, setFocusedThreatId] = useState<string>(timeMachineThreatId || '');
  const [sending, setSending] = useState(false);
  const [serviceStatus, setServiceStatus] = useState<'checking' | 'gemini' | 'unavailable'>('checking');
  const [lastError, setLastError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/assistant/status')
      .then((res) => (res.ok ? res.json() : { configured: false }))
      .then((data) => {
        if (!active) return;
        setServiceStatus(data?.configured ? 'gemini' : 'unavailable');
      })
      .catch(() => {
        if (!active) return;
        setServiceStatus('unavailable');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [assistantMessages, sending]);

  const focusedThreat = useMemo(
    () => (focusedThreatId ? threats.find((t) => t.id === focusedThreatId) ?? null : null),
    [threats, focusedThreatId],
  );

  const orgSummaryText = useMemo(() => {
    const score = computeOrganizationRiskScore(orgThreats);
    const band = getRiskBand(score);
    const open = orgThreats.filter((t) => t.status !== 'Resolved');
    const critical = open.filter((t) => t.severity === 'Critical').length;
    const high = open.filter((t) => t.severity === 'High').length;
    const resolved = orgThreats.filter((t) => t.status === 'Resolved').length;
    return `${orgThreats.length} synthetic threat records total, ${open.length} open (${critical} Critical, ${high} High), ${resolved} resolved, illustrative risk score ${score}/100 (${band.label}).`;
  }, [orgThreats]);

  const timestampNow = () =>
    new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }) + ' UTC';

  const appendDemoFallback = (question: string, reasonLabel?: string) => {
    const reply = buildDemoAssistantResponse({
      question,
      organization: selectedOrganization,
      orgThreats,
      selectedThreat: focusedThreat,
    });
    setAssistantMessages((prev) => [
      ...prev,
      {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: timestampNow(),
        source: 'demo',
        contextLabel: reasonLabel ?? 'Demonstration mode response (not live AI)',
      },
    ]);
  };

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    setLastError(null);
    setInput('');

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user' as const,
      content: trimmed,
      timestamp: timestampNow(),
    };
    setAssistantMessages((prev) => [...prev, userMsg]);
    setSending(true);

    // If live Gemini is already detected unavailable, immediately use clearly labeled demonstration response
    if (serviceStatus === 'unavailable') {
      await new Promise((r) => setTimeout(r, 260));
      appendDemoFallback(trimmed, 'Demonstration response · Live Gemini AI not configured');
      setSending(false);
      return;
    }

    try {
      const historyPayload = assistantMessages
        .filter((m) => m.source !== 'error')
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          context: {
            organizationName: selectedOrganization?.name ?? 'All Monitored Organizations',
            organizationSummary: orgSummaryText,
            selectedThreat: focusedThreat
              ? {
                  id: focusedThreat.id,
                  title: focusedThreat.title,
                  category: focusedThreat.category,
                  severity: focusedThreat.severity,
                  confidence: focusedThreat.confidence,
                  status: focusedThreat.status,
                  riskScore: focusedThreat.riskScore,
                  summary: focusedThreat.summary,
                  potentialImpact: focusedThreat.potentialImpact,
                  affectedAssets: focusedThreat.affectedAssets,
                  recommendedActions: focusedThreat.recommendedActions,
                }
              : null,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok || !data?.reply) {
        const errorText =
          data?.error || 'Live Gemini AI could not complete this request.';
        setLastError(errorText);
        if (data?.code === 'MISSING_KEY') {
          setServiceStatus('unavailable');
        }
        setAssistantMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: `${errorText}\n\nProviding a clearly labeled **demonstration response** below instead:`,
            timestamp: timestampNow(),
            source: 'error',
            contextLabel: 'Live AI unavailable',
          },
        ]);
        appendDemoFallback(trimmed, 'Fallback demonstration response (not live AI)');
        return;
      }

      setAssistantMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: timestampNow(),
          source: 'gemini',
          contextLabel: focusedThreat ? `Live Gemini AI · Context: ${focusedThreat.id}` : 'Live Gemini AI',
        },
      ]);
    } catch {
      const msg = 'Unable to reach the assistant API right now.';
      setLastError(msg);
      setAssistantMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `${msg}\n\nShowing a clearly labeled **demonstration response** below:`,
          timestamp: timestampNow(),
          source: 'error',
          contextLabel: 'Connection error',
        },
      ]);
      appendDemoFallback(trimmed, 'Fallback demonstration response (not live AI)');
    } finally {
      setSending(false);
    }
  };

  const clearChat = () => {
    setLastError(null);
    setAssistantMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content:
          'Conversation cleared. Choose a threat context above or select a suggested question to explore defensive recommendations.',
        timestamp: timestampNow(),
        source: serviceStatus === 'gemini' ? 'gemini' : 'demo',
        contextLabel:
          serviceStatus === 'gemini'
            ? 'Live Gemini AI ready'
            : 'Demonstration mode active (live AI unavailable)',
      },
    ]);
  };

  return (
    <div className="space-y-5 animate-panel-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mb-1">
            <span>Defensive cybersecurity advisor</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-medium ${
                serviceStatus === 'gemini' ? 'text-[#0D9488]' : 'text-[#D97706]'
              }`}
            >
              {serviceStatus === 'checking'
                ? 'Checking AI connection...'
                : serviceStatus === 'gemini'
                  ? 'Live Gemini AI connected'
                  : 'Demonstration Mode (live Gemini AI unavailable)'}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172554]">
            DarkShield Assistant
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Translate technical threat alerts into clear, plain-language defensive recommendations.
          </p>
        </div>

        <button
          type="button"
          onClick={clearChat}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#475569] bg-white border border-[#E2E8F0] rounded-lg hover:text-[#172554] hover:border-[#94A3B8] transition-colors whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Conversation
        </button>
      </div>

      {/* Main Conversational Surface */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Context & Suggested Questions */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#172554]">Analysis Context</h2>
            <div>
              <label htmlFor="ai-threat-context" className="block text-[11px] font-medium text-[#64748B] mb-1">
                Focused Threat Record
              </label>
              <select
                id="ai-threat-context"
                value={focusedThreatId}
                onChange={(e) => setFocusedThreatId(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-medium bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="">Entire organization scope</option>
                {orgThreats.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} — {t.title}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs text-[#64748B] leading-relaxed">
              Scope: <strong className="text-[#172554]">{selectedOrganization?.name ?? 'All Organizations'}</strong>.
              {focusedThreat && (
                <> Focusing on <strong className="text-[#172554]">{focusedThreat.id}</strong> ({focusedThreat.severity}, score {focusedThreat.riskScore}/100).</>
              )}
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2.5">
            <h2 className="text-sm font-semibold text-[#172554]">Suggested Questions</h2>
            <div className="space-y-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(q)}
                  className="w-full text-left px-3.5 py-2.5 text-xs font-medium text-[#172554] bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg hover:bg-[#EFF6FF] hover:border-[#2563EB]/50 hover:text-[#2563EB] transition-colors disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl p-4 text-xs text-[#475569] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Focused strictly on defensive awareness and remediation planning using synthetic demonstration records.
            </p>
          </div>
        </aside>

        {/* Chat Thread */}
        <section className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl flex flex-col min-h-[560px] max-h-[700px]">
          {lastError && (
            <div className="px-5 py-2.5 bg-[#FFFBEB] border-b border-[#FDE68A] text-xs text-[#92400E] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{lastError}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {assistantMessages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 ${
                      isUser
                        ? 'bg-[#2563EB] text-white'
                        : msg.source === 'error'
                          ? 'bg-[#FFFBEB] border border-[#FDE68A] text-[#172554]'
                          : 'bg-[#F5F8FC] border border-[#E2E8F0] text-[#172554]'
                    }`}
                  >
                    {isUser ? (
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    ) : (
                      <FormattedMessage content={msg.content} />
                    )}

                    <div
                      className={`mt-2 pt-1.5 text-[11px] flex flex-wrap items-center gap-2 ${
                        isUser
                          ? 'text-blue-100 border-t border-white/15'
                          : 'text-[#64748B] border-t border-[#E2E8F0]/70'
                      }`}
                    >
                      <span className="font-mono tabular-nums">{msg.timestamp}</span>
                      {!isUser && msg.contextLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              msg.source === 'gemini'
                                ? 'text-[#0D9488] font-medium'
                                : msg.source === 'demo'
                                  ? 'text-[#D97706] font-medium'
                                  : 'text-[#DC2626] font-medium'
                            }
                          >
                            {msg.contextLabel}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs text-[#64748B]">
                  {serviceStatus === 'gemini'
                    ? 'Analyzing synthetic threat context with Gemini...'
                    : 'Preparing clearly labeled demonstration response...'}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-4 border-t border-[#E2E8F0] flex items-center gap-2.5 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder="Ask about a threat, risk score, or defensive priority..."
              aria-label="Ask DarkShield Assistant a question"
              className="flex-1 h-10 px-3.5 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#2563EB] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="h-10 inline-flex items-center gap-2 px-4 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
