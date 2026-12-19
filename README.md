# HeroREAD — Vintage Live Broadsheet Newspaper

**HeroREAD** is an interactive old-school broadsheet newspaper web app built with Next.js, TypeScript, and Tailwind CSS.

## Features

- **Morning Newsstand Selector**: Choose one or multiple beats (`Tech`, `AI & Future`, `Games`, `Sports`, `Financial`, `Stocks & Crypto`, `World`, `Science & Space`, `Culture & Film`) or pick a one-click edition preset.
- **Rotary Printing Press Animation**: Fires up an animated HeroREAD printing press with spinning ink rollers, oscillating carriage, optional mechanical audio, and a live paper-feed unroll as articles & markets sync.
- **Authentic Weathered Broadsheet Layout**:
  - Dark walnut desk backdrop, stacked weathered newsprint sheet, and left-spine bookmark tabs (`FRONT`, `BEATS`, `MARKETS`, `SAVED`, `REPRINT`).
  - Live scrolling **Stocks, Crypto & Breaking News Ticker** bar.
  - **Lead Story Box**, **News & Wire** centerpiece, **4-Panel Quick Wire Strip**, **Wall St. & Crypto Ledger**, **On This Day in History**, and **Today in Pictures** gallery.
  - **Clipped Article Reader Modal** with full photo, extended excerpt fetching, bookmarking (`localStorage`), and print-to-PDF support.
  - **Reading Comfort Controls**: Toggle Standard/Large typography and Vintage Halftone/Full Color photography.

## Live Data Sources (Zero API Key Required)

- **News & Photos**: The Guardian, BBC, CNBC, GameSpot, Rock Paper Shotgun, Nintendo Life, MIT News AI, CoinDesk, and Spaceflight News API.
- **Markets & Crypto**: Yahoo Finance & CoinGecko.
- **Weather & History**: Open-Meteo & Wikipedia On This Day API.

## Local Development

```bash
npm install
npm run dev
```
