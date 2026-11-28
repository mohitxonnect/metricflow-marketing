import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://metricflow.example"),
  title: {
    default: "MetricFlow — Make every millisecond count",
    template: "%s — MetricFlow",
  },
  description:
    "See what slows your API down. Track latency, cache performance, and database queries in one developer-first observability platform.",
  openGraph: {
    title: "MetricFlow — Make every millisecond count",
    description:
      "Trace the slow path from API to database. Find the query, fix the cache, ship the fast path.",
    url: "https://metricflow.example",
    siteName: "MetricFlow",
    images: [
      {
        url: "https://metricflow.example/og-image.png",
        width: 1200,
        height: 630,
        alt: "MetricFlow API observability platform",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MetricFlow — Make every millisecond count",
    description: "See what slows your API down.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
