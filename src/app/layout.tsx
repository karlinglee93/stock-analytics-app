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
  title: "Stock Analytics",
  description: "Next.js stock analytics MVP dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-background text-foreground antialiased`}
      >
        <div className="flex min-h-screen flex-col md:flex-row">
          <aside className="border-b border-zinc-200 bg-white/80 px-4 py-3 backdrop-blur md:min-h-screen md:w-64 md:border-b-0 md:border-r md:px-6 md:py-6">
            <div className="flex items-center justify-between md:block">
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-semibold tracking-tight">
                  Stock Analytics
                </span>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">
                  MVP
                </span>
              </div>
            </div>
            <nav className="mt-4 flex gap-2 text-sm md:mt-8 md:flex-col">
              <Link
                href="/"
                className="rounded-md px-3 py-2 font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
              >
                Dashboard
              </Link>
              <Link
                href="/screener"
                className="rounded-md px-3 py-2 font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
              >
                Screener
              </Link>
              <Link
                href="/backtest"
                className="rounded-md px-3 py-2 font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
              >
                Backtesting
              </Link>
            </nav>
          </aside>
          <main className="flex-1 bg-zinc-50 px-4 py-4 md:px-8 md:py-6">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

