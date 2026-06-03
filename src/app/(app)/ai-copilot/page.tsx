"use client";

import { AIInsightsFeed } from "@/components/dashboard/AIInsightsFeed";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAppStore } from "@/store/appStore";
import { Badge, StatBadge } from "@/components/ui/Badge";
import { getRecommendationColor, formatDate, cn } from "@/lib/utils";
import { Brain, MessageSquare, Sparkles, Send } from "lucide-react";
import { useState } from "react";

const EXAMPLE_QUERIES = [
  "Why is NVDA moving today?",
  "Which holdings are underperforming expectations?",
  "What should I rebalance this quarter?",
  "Which semiconductor companies are gaining institutional momentum?",
  "Show me my highest conviction short-term opportunities",
  "How does my portfolio compare to Coatue's positioning?",
];

function AIChatInterface() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "ai",
      content:
        "Hello! I'm your AI Investment Copilot. I've analyzed your portfolio and the current market environment. Ask me anything about your holdings, market trends, rebalancing opportunities, or sector analysis.",
    },
  ]);

  const handleSend = () => {
    if (!query.trim()) return;
    setMessages((prev) => [
      ...prev,
      { role: "user", content: query },
      {
        role: "ai",
        content: `I'm analyzing your portfolio context and market data for: "${query}". In a live deployment, this would connect to the FastAPI backend with LangChain agents, vector memory, and real-time market data. The AI would provide a detailed, personalized response based on your specific holdings and investment thesis.`,
      },
    ]);
    setQuery("");
  };

  return (
    <Card className="flex flex-col h-[500px]">
      <CardHeader
        title="AI Copilot Chat"
        subtitle="Natural language portfolio intelligence"
        icon={<MessageSquare className="h-4 w-4" />}
      />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={cn(
              "rounded-lg px-3 py-2.5 text-xs leading-relaxed max-w-[90%]",
              msg.role === "user"
                ? "ml-auto bg-indigo-600 text-white"
                : "bg-[#0f1117] border border-[#2a3147] text-slate-300"
            )}
          >
            {msg.role === "ai" && (
              <div className="flex items-center gap-1.5 mb-1.5">
                <Sparkles className="h-3 w-3 text-indigo-400" />
                <span className="text-[10px] font-medium text-indigo-400">InvestIQ AI</span>
              </div>
            )}
            {msg.content}
          </div>
        ))}
      </div>

      {/* Example queries */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {EXAMPLE_QUERIES.slice(0, 3).map((q) => (
          <button
            key={q}
            onClick={() => setQuery(q)}
            className="rounded-lg border border-[#2a3147] bg-[#0f1117] px-2 py-1 text-[10px] text-slate-500 hover:border-indigo-500/30 hover:text-indigo-400 transition-all"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Ask about your portfolio, markets, or strategies..."
          className="flex-1 rounded-lg border border-[#2a3147] bg-[#0f1117] px-3 py-2 text-xs text-slate-300 placeholder-slate-600 outline-none focus:border-indigo-500/50 transition-colors"
        />
        <button
          onClick={handleSend}
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white transition hover:bg-indigo-700"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </Card>
  );
}

function RecommendationsGrid() {
  const { recommendations } = useAppStore();
  const typeLabel: Record<string, string> = {
    buy: "BUY",
    sell: "SELL",
    trim: "TRIM",
    hold: "HOLD",
    rebalance: "REBALANCE",
    alert: "ALERT",
    opportunity: "OPPORTUNITY",
  };

  return (
    <Card>
      <CardHeader
        title="All Recommendations"
        subtitle={`${recommendations.filter((r) => !r.dismissed).length} active`}
        icon={<Brain className="h-4 w-4" />}
      />
      <div className="space-y-3">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className={cn(
              "rounded-lg border border-[#2a3147] bg-[#0f1117] p-3 transition-all",
              rec.dismissed && "opacity-40"
            )}
          >
            <div className="flex items-start gap-2 flex-wrap">
              <Badge className={getRecommendationColor(rec.type)}>
                {typeLabel[rec.type] ?? rec.type}
              </Badge>
              {rec.ticker && (
                <span className="font-mono text-xs font-bold text-white">{rec.ticker}</span>
              )}
              <Badge variant={rec.priority === "high" ? "danger" : rec.priority === "medium" ? "warning" : "default"}>
                {rec.priority}
              </Badge>
              <span className="ml-auto text-[10px] text-slate-600">{formatDate(rec.generatedAt, true)}</span>
            </div>
            <p className="mt-2 text-xs font-medium text-slate-200">{rec.title}</p>
            <p className="mt-1 text-[11px] text-slate-500">{rec.reasoning}</p>

            {/* Signals */}
            <div className="mt-2 space-y-0.5">
              {rec.signals.map((sig, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[10px] text-slate-600">
                  <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-indigo-500" />
                  {sig}
                </div>
              ))}
            </div>

            <div className="mt-2 flex items-center gap-4">
              {rec.upside !== undefined && (
                <span className="text-[11px] text-emerald-400 font-medium">↑ {rec.upside}% upside</span>
              )}
              {rec.downside !== undefined && (
                <span className="text-[11px] text-red-400 font-medium">↓ {Math.abs(rec.downside)}% risk</span>
              )}
              <div className="ml-auto flex items-center gap-1">
                <div className="h-1 w-20 rounded-full bg-[#2a3147]">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${rec.confidence}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-600">{rec.confidence}% confidence</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function AICopilotPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AIChatInterface />
        <AIInsightsFeed />
      </div>
      <RecommendationsGrid />
    </div>
  );
}
