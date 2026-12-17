import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "700", "800", "900"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#041d31",
};

export const metadata: Metadata = {
  title: "Fish Fish Live — Рыбья-Рыбья Жизнь (3D Подводный мир)",
  description:
    "Интерактивная 3D-игра Fish Fish Live (Рыбья-Рыбья Жизнь): 54 вида рыб, подводные деревни, шахты, леса, глубина 1000 м, недвижимость, кузницы, отели, кланы и эволюция!",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Fish Fish Live",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className={nunito.className}>{children}</body>
    </html>
  );
}
