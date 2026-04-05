"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Calendar, BarChart3, CreditCard, Sparkles, Home, Image } from "lucide-react";

const NAV_ITEMS = [
  { href: "/",           label: "Overview",   icon: Home },
  { href: "/content",    label: "Content",    icon: Calendar },
  { href: "/photos",     label: "Photos",     icon: Image },
  { href: "/experiments", label: "Experiments", icon: Sparkles },
  { href: "/analytics",  label: "Analytics",  icon: BarChart3 },
  { href: "/sales",      label: "Sales",      icon: CreditCard },
];

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <nav className="w-60 border-r border-[rgba(26,26,26,0.08)] p-6 bg-paper">
      <div className="mb-10">
        <h1 className="text-xl font-serif">Dear Frank</h1>
        <p className="text-xs text-muted mt-1">Command Center</p>
      </div>
      <ul className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                  active
                    ? "bg-warmth text-ink font-medium"
                    : "text-muted hover:bg-[rgba(26,26,26,0.04)] hover:text-ink"
                )}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-10 pt-6 border-t border-[rgba(26,26,26,0.08)]">
        <p className="text-xs text-muted">@frank.the.goldie</p>
        <p className="text-xs text-muted mt-1">80 followers · growing</p>
      </div>
    </nav>
  );
}
