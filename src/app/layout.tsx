import type { Metadata } from "next";
import "./globals.css";
import { DashboardNav } from "@/components/dashboard/nav";

export const metadata: Metadata = {
  title: "Dear Frank — Command Center",
  description: "Ops dashboard for Dear Frank",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen flex">
          <DashboardNav />
          <main className="flex-1 p-8 max-w-6xl">{children}</main>
        </div>
      </body>
    </html>
  );
}
