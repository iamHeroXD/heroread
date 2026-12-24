import type { Metadata } from "next";
import {
  IBM_Plex_Mono,
  Newsreader,
  Oswald,
  Playfair_Display,
  Special_Elite,
} from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-oswald",
});

const typewriter = Special_Elite({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-typewriter",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "HeroNews — Your Custom Live Vintage Broadsheet",
  description:
    "Select today's beats, fire up the vintage printing press, and read HeroNews — a custom live broadsheet newspaper with 30-second executive briefs, market sparklines, weather, and history.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${newsreader.variable} ${oswald.variable} ${typewriter.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full wood-desk text-[#1c1712] selection:bg-[#2b2319] selection:text-[#f2ead9]">
        {children}
      </body>
    </html>
  );
}
