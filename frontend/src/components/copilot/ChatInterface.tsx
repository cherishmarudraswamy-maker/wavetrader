'use client'

import { useState, useRef, useEffect } from 'react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { copilotApi } from '@/lib/api'
import type { ChatMessage } from '@/types/analytics'
import { Bot, Send, User, Loader2, Sparkles, RefreshCw, Lightbulb } from 'lucide-react'
import { cn } from '@/lib/utils'

const SUGGESTED_QUESTIONS = [
  'What is my current portfolio allocation by sector?',
  'Which of my holdings have the strongest unrealized gains?',
  'What are my riskiest positions right now?',
  'How concentrated is my portfolio?',
  'Which holdings should I consider trimming?',
  'What sectors am I overweight compared to S&P 500?',
  'Analyze my short-term bucket performance',
  'What is my biggest risk exposure?',
]

export default function ChatInterface() {
  const { currentPortfolio } = usePortfolioStore()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await copilotApi.chat(
        text.trim(),
        messages
      )
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, assistantMessage])
    } catch {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content:
          'I encountered an error processing your request. Please check that the backend is running and your OpenAI API key is configured.',
        timestamp: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="card mb-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-terminal-cyan/10 border border-terminal-cyan/20 flex items-center justify-center">
          <Bot className="w-4 h-4 text-terminal-cyan" />
        </div>
        <div>
          <div className="text-sm font-semibold text-text-primary">AI Investment Copilot</div>
          <div className="text-xs text-text-muted">
            {currentPortfolio
              ? `Analyzing ${currentPortfolio.holdings.length} positions · $${(currentPortfolio.totalValue / 1000).toFixed(1)}K portfolio`
              : 'Upload a portfolio to enable full portfolio analysis'}
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="ml-auto btn-ghost text-xs"
          >
            <RefreshCw className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
        {messages.length === 0 ? (
          <div className="space-y-4">
            {/* Welcome */}
            <div className="card border border-terminal-cyan/10 bg-terminal-cyan/5">
              <div className="flex gap-3">
                <Sparkles className="w-4 h-4 text-terminal-cyan mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-text-primary font-medium mb-1">
                    Hello! I&apos;m your AI Investment Copilot.
                  </p>
                  <p className="text-xs text-text-secondary">
                    I have full context of your portfolio, sector allocations, risk metrics, and
                    investment buckets. Ask me anything — from &quot;What should I rebalance?&quot;
                    to &quot;Which holdings are showing the strongest momentum signals?&quot;
                  </p>
                </div>
              </div>
            </div>

            {/* Suggested questions */}
            <div>
              <div className="flex items-center gap-1.5 text-xs text-text-muted mb-2">
                <Lightbulb className="w-3.5 h-3.5" />
                Suggested questions
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="text-left text-xs px-3 py-2.5 rounded-lg bg-terminal-elevated border border-terminal-border hover:border-terminal-cyan/30 hover:bg-terminal-hover text-text-secondary hover:text-text-primary transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={cn('flex gap-3 animate-slide-up', msg.role === 'user' && 'flex-row-reverse')}
            >
              {/* Avatar */}
              <div
                className={cn(
                  'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5',
                  msg.role === 'assistant'
                    ? 'bg-terminal-cyan/10 border border-terminal-cyan/20'
                    : 'bg-terminal-purple/10 border border-terminal-purple/20'
                )}
              >
                {msg.role === 'assistant' ? (
                  <Bot className="w-3.5 h-3.5 text-terminal-cyan" />
                ) : (
                  <User className="w-3.5 h-3.5 text-terminal-purple" />
                )}
              </div>

              {/* Bubble */}
              <div
                className={cn(
                  'max-w-[80%] rounded-xl px-4 py-3 text-sm',
                  msg.role === 'assistant'
                    ? 'bg-terminal-card border border-terminal-border text-text-primary'
                    : 'bg-terminal-purple/10 border border-terminal-purple/20 text-text-primary'
                )}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                <div className="text-[9px] text-text-muted mt-1.5">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex gap-3 animate-fade-in">
            <div className="w-7 h-7 rounded-lg bg-terminal-cyan/10 border border-terminal-cyan/20 flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5 text-terminal-cyan" />
            </div>
            <div className="bg-terminal-card border border-terminal-border rounded-xl px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-terminal-cyan" />
                Analyzing your portfolio…
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            currentPortfolio
              ? 'Ask anything about your portfolio…'
              : 'Upload a portfolio first to enable full analysis…'
          }
          className="input-dark flex-1"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className={cn(
            'px-4 py-2 rounded-lg transition-all',
            input.trim() && !isLoading
              ? 'bg-terminal-cyan text-terminal-base hover:bg-terminal-cyan-bright'
              : 'bg-terminal-hover text-text-muted cursor-not-allowed'
          )}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </div>
  )
}
