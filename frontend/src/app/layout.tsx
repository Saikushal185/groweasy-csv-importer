import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "GrowEasy — AI CSV Importer",
  description:
    "Upload any CSV and let AI map it into GrowEasy CRM format.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
        <ThemeProvider>
          <div className="app-bg min-h-screen">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
