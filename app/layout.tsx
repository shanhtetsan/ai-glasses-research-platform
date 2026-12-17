import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Glasses Research Platform",
  description: "Research capture & review dashboard",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-bg text-fg">
        <header className="flex items-center gap-6 border-b border-border px-4 py-2.5 text-sm">
          <span className="font-semibold tracking-tight">
            ai-glasses-research
          </span>
          <nav className="flex items-center gap-4 text-fg-muted">
            <Link href="/" className="hover:text-fg">
              Sessions
            </Link>
            <Link href="/live" className="hover:text-fg">
              Live
            </Link>
          </nav>
        </header>
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}
