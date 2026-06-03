"use client";

import { Card, CardHeader } from "@/components/ui/Card";
import { Settings, User, Bell, Database, Brain, Shield } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="max-w-2xl space-y-5 animate-fade-in">
      <h2 className="text-lg font-bold text-white">Settings</h2>

      {[
        { icon: User, title: "Investor Profile", desc: "Risk tolerance, investment style, goals", items: ["Risk Profile: Aggressive Growth", "Primary Goal: Long-term Wealth Compounding", "Secondary: Short-term Alpha"] },
        { icon: Bell, title: "Alert Preferences", desc: "Configure AI alerts and notifications", items: ["Price alerts: Enabled", "Earnings alerts: Enabled", "AI Insights: All priorities", "Macro alerts: High priority only"] },
        { icon: Brain, title: "AI Copilot Settings", desc: "Tune AI behavior and analysis parameters", items: ["Analysis depth: Deep", "Preferred data sources: Institutional + News + Macro", "Recommendation frequency: Real-time", "Explanation detail: Comprehensive"] },
        { icon: Database, title: "Data Connections", desc: "Market data and API connections", items: ["Market Data: Configure API key", "SEC EDGAR: Connected", "Polygon.io: Not connected", "Alpha Vantage: Not connected"] },
        { icon: Shield, title: "Security", desc: "Account security settings", items: ["2FA: Not configured", "Session timeout: 4 hours", "API key rotation: Manual"] },
      ].map(({ icon: Icon, title, desc, items }) => (
        <Card key={title} hover>
          <CardHeader title={title} subtitle={desc} icon={<Icon className="h-4 w-4" />} />
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item} className="flex items-center justify-between text-xs">
                <span className="text-slate-400">{item.split(":")[0]}</span>
                <span className="text-slate-600">{item.split(":")[1]?.trim()}</span>
              </div>
            ))}
          </div>
          <button className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
            Edit settings →
          </button>
        </Card>
      ))}
    </div>
  );
}
