import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/providers";
import { PostHogProvider } from "@/features/analytics/posthog";
import { PwaRegister } from "@/components/pwa/register";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Blendr — All In One Unisex OS",
    template: "%s · Blendr",
  },
  description:
    "Booking, payments, tipping, and business operations for beauty and wellness professionals.",
  applicationName: "Blendr",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Blendr",
  },
  icons: {
    icon: [{ url: "/brand/blendr-icon.png", type: "image/png" }],
    apple: [{ url: "/brand/blendr-icon.png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#061126",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans">
        <PostHogProvider>
          <Providers>
            {children}
            <PwaRegister />
          </Providers>
        </PostHogProvider>
      </body>
    </html>
  );
}
