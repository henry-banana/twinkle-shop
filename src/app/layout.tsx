import type { Metadata } from "next";
import { Geist, Geist_Mono, Lora } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const lora = Lora({
  variable: "--font-heading-serif",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: "Twinkle Heart",
  description: "Cute as a bow stealing the show 🎀",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} ${lora.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {process.env.NODE_ENV !== "production" && (
          <div
            className="bg-amber-100 px-4 py-2 text-center text-xs font-bold text-amber-950"
            role="status"
          >
            Chế độ phát triển: đang dùng PGlite và local storage, không phải
            Neon/Google Drive thật.
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
