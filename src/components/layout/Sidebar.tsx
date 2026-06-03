"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  TrendingUp,
  Eye,
  Brain,
  BarChart3,
  Bell,
  Settings,
  ChevronLeft,
  Zap,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/appStore";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/portfolio", label: "Portfolio", icon: BriefcaseBusiness },
  { href: "/market-intelligence", label: "Market Intel", icon: Globe },
  { href: "/ai-copilot", label: "AI Copilot", icon: Brain },
  { href: "/performance", label: "Performance", icon: BarChart3 },
  { href: "/watchlist", label: "Watchlist", icon: Eye },
  { href: "/alerts", label: "Alerts", icon: Bell },
];

const bottomItems = [
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar } = useAppStore();

  return (
    <aside
      className={cn(
        "relative flex h-screen flex-col border-r border-[#2a3147] bg-[#0f1117] transition-all duration-300",
        sidebarCollapsed ? "w-16" : "w-56"
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center gap-3 border-b border-[#2a3147] px-4">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-600">
          <TrendingUp className="h-4 w-4 text-white" />
        </div>
        {!sidebarCollapsed && (
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">InvestIQ</div>
            <div className="truncate text-[10px] text-slate-500">AI Copilot</div>
          </div>
        )}
      </div>

      {/* AI Status */}
      {!sidebarCollapsed && (
        <div className="mx-3 mt-3 flex items-center gap-2 rounded-lg bg-indigo-500/10 px-3 py-2">
          <Zap className="h-3 w-3 text-indigo-400" />
          <span className="text-[10px] font-medium text-indigo-400">
            AI Copilot Active
          </span>
          <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </div>
      )}

      {/* Nav */}
      <nav className="mt-3 flex-1 space-y-0.5 px-2">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              title={sidebarCollapsed ? label : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
                active
                  ? "bg-indigo-500/15 text-indigo-400"
                  : "text-slate-500 hover:bg-[#1e2433] hover:text-slate-300"
              )}
            >
              <Icon className={cn("h-4 w-4 flex-shrink-0", active ? "text-indigo-400" : "")} />
              {!sidebarCollapsed && <span>{label}</span>}
              {active && !sidebarCollapsed && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t border-[#2a3147] px-2 py-3 space-y-0.5">
        {bottomItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            title={sidebarCollapsed ? label : undefined}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition-all hover:bg-[#1e2433] hover:text-slate-300"
          >
            <Icon className="h-4 w-4 flex-shrink-0" />
            {!sidebarCollapsed && <span>{label}</span>}
          </Link>
        ))}

        {/* Collapse toggle */}
        <button
          onClick={toggleSidebar}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-all hover:bg-[#1e2433] hover:text-slate-400"
        >
          <ChevronLeft
            className={cn(
              "h-4 w-4 flex-shrink-0 transition-transform duration-300",
              sidebarCollapsed && "rotate-180"
            )}
          />
          {!sidebarCollapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
