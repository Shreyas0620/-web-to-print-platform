import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/providers/cart-provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Digital Heroes — Precision Web-to-Print Platform",
  description:
    "Custom labels, race & event numbers, MTB boards, stamps, trophies, and laser-cut fabrication with instant pricing and browser-based artwork design.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen bg-[#F7F6F2] text-[#17251F] antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
