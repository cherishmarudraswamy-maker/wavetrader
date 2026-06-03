"use client";

import { Card, CardHeader } from "@/components/ui/Card";
import { Bell, BellOff, Zap } from "lucide-react";

const MOCK_ALERTS = [
  { id: "a-1", type: "price", title: "NVDA approaching target price", desc: "NVDA is within 3% of your $140 target price.", time: "2m ago", priority: "high", active: true },
  { id: "a-2", type: "ai", title: "AI Insight: New institutional position in ARM", desc: "Tiger Global opened a new $244M position in ARM. This overlaps with your watchlist.", time: "1h ago", priority: "high", active: true },
  { id: "a-3", type: "macro", title: "Fed meeting tomorrow — rate decision expected", desc: "FOMC meeting scheduled. Market pricing 72% probability of hold.", time: "3h ago", priority: "medium", active: true },
  { id: "a-4", type: "earnings", title: "MSFT earnings in 5 days", desc: "Microsoft Q2 earnings report. Est. EPS $3.27, Revenue $68.1B.", time: "5h ago", priority: "medium", active: true },
  { id: "a-5", type: "portfolio", title: "Portfolio concentration alert", desc: "Cloud Computing sector now at 19% vs. 15% target. Consider rebalancing.", time: "1d ago", priority: "low", active: false },
];

const typeIcon: Record<string, string> = {
  price: "💰",
  ai: "🤖",
  macro: "🌐",
  earnings: "📊",
  portfolio: "⚖️",
};

const priorityColor: Record<string, string> = {
  high: "border-l-red-500",
  medium: "border-l-amber-500",
  low: "border-l-slate-600",
};

export default function AlertsPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Alerts & Notifications</h2>
        <button className="flex items-center gap-2 rounded-lg border border-[#2a3147] px-3 py-2 text-xs text-slate-500 hover:border-indigo-500/30 hover:text-slate-300 transition-all">
          <Zap className="h-3.5 w-3.5" />
          Configure Alerts
        </button>
      </div>

      <Card>
        <CardHeader
          title="Recent Alerts"
          subtitle={`${MOCK_ALERTS.filter((a) => a.active).length} unread`}
          icon={<Bell className="h-4 w-4" />}
        />
        <div className="space-y-2">
          {MOCK_ALERTS.map((alert) => (
            <div
              key={alert.id}
              className={`flex gap-3 rounded-lg border-l-2 border border-[#2a3147] bg-[#0f1117] p-3 ${priorityColor[alert.priority]} ${!alert.active ? "opacity-50" : ""}`}
            >
              <span className="text-base">{typeIcon[alert.type]}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-200">{alert.title}</p>
                  <span className="text-[10px] text-slate-600 flex-shrink-0">{alert.time}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">{alert.desc}</p>
              </div>
              {!alert.active && <BellOff className="h-3.5 w-3.5 flex-shrink-0 text-slate-700 mt-0.5" />}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
