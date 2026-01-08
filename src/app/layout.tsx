import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Brainac — Your AI Reading Companion",
  description: "Talk to Brainac about any book. Get insights on characters, storylines, and situations — without spoilers.",
  icons: {
    icon: "/favicon.ico",
  },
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
