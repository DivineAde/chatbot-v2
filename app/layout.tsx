import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Divine Chatbot | Your Intelligent AI Assistant",
  description: "An advanced, AI-powered chatbot designed by Divine. Enjoy seamless conversations, a beautiful modern UI, and state-of-the-art intelligent responses.",
  keywords: ["AI", "Chatbot", "Divine", "React", "Next.js", "OpenRouter", "AI Assistant", "Web App"],
  authors: [{ name: "Divine" }],
  creator: "Divine",
  openGraph: {
    title: "Divine Chatbot - Next-Gen AI Assistant",
    description: "Experience the fastest and most elegant AI chat interface crafted by Divine.",
    url: "https://divine-chatbot.vercel.app",
    siteName: "Divine Chatbot",
    images: [
      {
        url: "/letter-d.png",
        width: 512,
        height: 512,
        alt: "Divine Chatbot Logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Divine Chatbot",
    description: "Experience the fastest and most elegant AI chat interface crafted by Divine.",
    images: ["/letter-d.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
