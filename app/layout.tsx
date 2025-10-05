import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Domain Valuation SaaS",
  description: "AI-powered domain name evaluation and generation",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
