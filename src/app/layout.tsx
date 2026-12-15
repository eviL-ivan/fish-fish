import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Коралловый Дрифт — 3D Подводный мир и гонки рыбок",
  description:
    "Интерактивная 3D-игра на Next.js и Three.js: плавай в роли тропической рыбки, собирай стаю и соревнуйся в подводных гонках!",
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
