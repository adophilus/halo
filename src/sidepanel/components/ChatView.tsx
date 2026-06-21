// ============================================================================
// Halo — Chat View
// ============================================================================

import { useState, useRef, useEffect } from 'react';
import { useStore } from '../../store';
import { runInference, buildSystemPrompt } from '../../lib/og/compute';
import type { ChatMessage, PageContent, TeeProof } from '../../types';

const QUICK_ACTIONS = [
  { label: 'Summarize', prompt: 'Summarize this page in a few key points.' },
  { label: 'Explain', prompt: 'Explain the main concepts on this page in simple terms.' },
  { label: 'Key Takeaways', prompt: 'What are the most important takeaways from this page?' },
];

export default function ChatView() {
  const {
    messages,
    addMessage,
    updateMessage,
    pageContent,
    setPageContent,
    privacy,
    setPrivacy,
    service,
    isLoading,
    setLoading,
    error,
    setError,
  } = useStore();

  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fetch page content from the active tab
  async function fetchPageContent(): Promise<PageContent | null> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) return null;

      const response = await chrome.tabs.sendMessage(tab.id, {
        type: 'GET_PAGE_CONTENT',
      });

      if (response?.content) {
        setPageContent(response.content);
        return response.content;
      }
    } catch (err) {
      console.warn('[Halo] Could not get page content:', err);
    }
    return null;
  }

  // Send a message to the AI
  async function handleSend(promptText?: string) {
    const text = (promptText || input).trim();
    if (!text || isLoading) return;

    setError(null);
    setInput('');

    // Add user message
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    addMessage(userMsg);

    // Add placeholder assistant message (for streaming-like UX)
    const assistantId = crypto.randomUUID();
    const placeholderMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };
    addMessage(placeholderMsg);

    setLoading(true, 'Processing through sealed inference...');

    try {
      // 1. Get page content
      const content = await fetchPageContent();

      // 2. Build system prompt with page context
      const systemPrompt = buildSystemPrompt(
        content
          ? {
              title: content.title,
              url: content.url,
              excerpt: content.excerpt,
            }
          : undefined
      );

      // 3. Construct messages (include page text as context)
      const pageContext = content
        ? `\n\n--- PAGE CONTENT (${content.title}) ---\n${content.text.slice(0, 8000)}`
        : '';

      const apiMessages = [
        { role: 'system', content: systemPrompt },
        ...messages
          .filter((m) => m.id !== assistantId)
          .map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: text + pageContext },
      ];

      // 4. Run inference through 0G Compute (TEE-sealed)
      const { text: responseText, proof } = await runInference(apiMessages);

      // 5. Update the assistant message with the response
      updateMessage(assistantId, {
        content: responseText,
        sealed: true,
        teeVerified: proof?.verified ?? null,
        providerAddress: proof?.providerAddress || service?.provider,
      });

      // 6. Update privacy status
      setPrivacy({
        inferenceSealed: true,
        teeVerified: proof?.verified ?? false,
        dataExposedBytes: 0,
        lastVerification: proof?.timestamp ?? null,
        totalRequests: privacy.totalRequests + 1,
      });
    } catch (err: any) {
      console.error('[Halo] Inference error:', err);
      setError(err.message || 'Inference failed. Make sure your account is funded.');

      // Update placeholder with error
      updateMessage(assistantId, {
        content: `⚠️ Error: ${err.message || 'Inference failed'}. Check that your 0G account is funded.`,
        sealed: false,
      });
    } finally {
      setLoading(false);
    }
  }

  // Empty state
  if (messages.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 py-8">
        <div className="mb-6 text-center">
          <h2 className="text-lg font-semibold text-halo-text">
            How can I help?
          </h2>
          <p className="mt-1 text-sm text-halo-text-dim">
            Ask about the current page, or try a quick action:
          </p>
        </div>

        {/* Quick Actions */}
        <div className="w-full space-y-2">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.label}
              onClick={() => handleSend(action.prompt)}
              disabled={isLoading}
              className="halo-btn-secondary w-full text-left"
            >
              <span className="font-medium">{action.label}</span>
              <span className="ml-2 text-xs text-halo-text-muted">
                {action.prompt}
              </span>
            </button>
          ))}
        </div>

        {/* Service status */}
        {service && (
          <div className="mt-6 text-center">
            <span className="privacy-badge privacy-badge-sealed">
              <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
              {service.model} · {service.teeMode}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Chat view with messages
  return (
    <div className="flex h-full flex-col">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex items-center gap-2 px-2">
            <div className="flex gap-1">
              <div className="h-2 w-2 animate-bounce rounded-full bg-halo-primary" style={{ animationDelay: '0ms' }} />
              <div className="h-2 w-2 animate-bounce rounded-full bg-halo-primary" style={{ animationDelay: '150ms' }} />
              <div className="h-2 w-2 animate-bounce rounded-full bg-halo-primary" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-xs text-halo-text-muted">
              {useStore.getState().loadingMessage}
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Error */}
      {error && (
        <div className="mx-4 mb-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2">
          <p className="text-xs text-red-400">{error}</p>
        </div>
      )}

      {/* Quick Actions (compact) */}
      <div className="flex gap-2 px-4 py-2">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.label}
            onClick={() => handleSend(action.prompt)}
            disabled={isLoading}
            className="rounded-lg bg-halo-surface px-2.5 py-1 text-xs font-medium text-halo-text-dim
                       hover:bg-halo-card hover:text-halo-text transition-colors
                       disabled:opacity-50"
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="border-t border-halo-border p-4">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask about this page..."
            rows={1}
            className="halo-input flex-1 resize-none text-sm"
            style={{ minHeight: '40px', maxHeight: '120px' }}
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="halo-btn-primary shrink-0"
            aria-label="Send"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <path d="M3 12l18-8-8 18-2-7-8-3z" fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Message Bubble ---

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end animate-slide-up">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-halo-primary px-3.5 py-2.5">
          <p className="text-sm text-white whitespace-pre-wrap">{message.content}</p>
        </div>
      </div>
    );
  }

  // Assistant message
  return (
    <div className="flex flex-col gap-1 animate-slide-up">
      <div className="max-w-[90%] rounded-2xl rounded-bl-sm bg-halo-card border border-halo-border px-3.5 py-2.5">
        {/* Halo avatar */}
        <div className="mb-1.5 flex items-center gap-1.5">
          <div className="flex h-4 w-4 items-center justify-center rounded-md bg-gradient-to-br from-halo-primary to-halo-accent">
            <div className="h-1.5 w-1.5 rounded-full bg-white" />
          </div>
          <span className="text-xs font-medium text-halo-text-dim">Halo</span>
        </div>
        <p className="text-sm text-halo-text whitespace-pre-wrap">
          {message.content || '...'}
        </p>
      </div>

      {/* Privacy badges */}
      {message.sealed && (
        <div className="flex items-center gap-2 px-1">
          {message.teeVerified === true && (
            <span className="privacy-badge privacy-badge-sealed">
              <CheckIcon />
              TEE Verified
            </span>
          )}
          {message.teeVerified === false && (
            <span className="privacy-badge bg-red-500/10 text-red-400 border border-red-500/20">
              <WarningIcon />
              TEE Unverified
            </span>
          )}
          {message.teeVerified === null && !isLoading && (
            <span className="privacy-badge bg-halo-surface text-halo-text-muted border border-halo-border">
              Sealed (no proof)
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none">
      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none">
      <path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
