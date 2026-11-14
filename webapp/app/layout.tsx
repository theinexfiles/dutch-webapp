import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DUTCH — The Royal Table",
  description: "A game of memory, nerve and a little sabotage. Play Classic Dutch with friends.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
