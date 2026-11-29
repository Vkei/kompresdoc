import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KompresDoc — 100% Offline Client-Side PDF Compressor",
  description: "Shrink heavy PDF documents locally in your browser without uploading to any server. Free, ultra-fast, and completely private.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col antialiased selection:bg-emerald-500/20 selection:text-emerald-300">
        {children}
      </body>
    </html>
  );
}
