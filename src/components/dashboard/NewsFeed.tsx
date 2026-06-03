"use client";

import { Newspaper, ExternalLink } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAppStore } from "@/store/appStore";
import { getSentimentColor, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const sentimentDot: Record<string, string> = {
  positive: "bg-emerald-400",
  negative: "bg-red-400",
  neutral: "bg-slate-500",
};

export function NewsFeed() {
  const { news } = useAppStore();
  const sorted = [...news].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return (
    <Card>
      <CardHeader
        title="Market Intelligence"
        subtitle="AI-curated news"
        icon={<Newspaper className="h-4 w-4" />}
      />
      <div className="space-y-3">
        {sorted.map((item) => (
          <div
            key={item.id}
            className="group flex gap-3 rounded-lg border border-transparent p-2 transition-all hover:border-[#2a3147] hover:bg-[#0f1117]"
          >
            {/* Sentiment indicator */}
            <div className="mt-1.5 flex-shrink-0">
              <span className={cn("block h-2 w-2 rounded-full", sentimentDot[item.sentiment])} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium leading-snug text-slate-300 group-hover:text-white">
                  {item.title}
                </p>
                <ExternalLink className="h-3 w-3 flex-shrink-0 text-slate-600 opacity-0 group-hover:opacity-100" />
              </div>

              {/* Tickers */}
              {item.tickers.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {item.tickers.map((t) => (
                    <span
                      key={t}
                      className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-mono font-medium text-indigo-400"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              {/* AI Summary */}
              {item.aiSummary && (
                <p className="mt-1.5 rounded-md bg-indigo-500/5 px-2 py-1 text-[10px] text-indigo-300/70 border border-indigo-500/10">
                  🤖 {item.aiSummary}
                </p>
              )}

              <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-600">
                <span>{item.source}</span>
                <span>·</span>
                <span>{formatDate(item.publishedAt, true)}</span>
                <span>·</span>
                <span className={getSentimentColor(item.sentiment)}>
                  {item.sentiment}
                </span>
                <span className="ml-auto">Relevance: {item.relevanceScore}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
