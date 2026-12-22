import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SyntheticDemoBanner } from "@/components/synthetic-demo-banner";
import "./globals.css";

export const metadata: Metadata = {
  title: "AP Care — Coordinated Campus Healthcare",
  description:
    "Multi-tenant digital healthcare coordination platform by Ally Partners. Coordinator only — independent partner laboratories perform testing and clinical release."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-[#3B3E95] focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <SyntheticDemoBanner />
        <div id="main-content">{children}</div>
      </body>
    </html>
  );
}
