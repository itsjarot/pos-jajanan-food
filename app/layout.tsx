import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DM_Sans, Fraunces, Manrope } from "next/font/google";
import "./globals.css";

export const dynamic = "force-dynamic";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

function basisMetadata(): URL {
  try {
    return new URL(process.env.SITE_URL ?? "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: basisMetadata(),
  title: "Kasir · Jajanan Fooddd",
  description: "Sistem kasir Jajanan Fooddd",
  robots: { index: false, follow: false },
  alternates: { canonical: "/" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="id"
      className={`${dmSans.variable} ${manrope.variable} ${fraunces.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
