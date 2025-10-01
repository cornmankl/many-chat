import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "WhatsApp Hybrid Bot - Enterprise Edition",
    description: "A comprehensive, enterprise-grade WhatsApp bot management dashboard built with modern technologies and production-ready architecture.",
    keywords: ["WhatsApp", "Bot", "Dashboard", "Next.js", "TypeScript", "Tailwind CSS", "shadcn/ui", "AI development", "React"],
    authors: [{ name: "WhatsApp Bot Team" }],
    openGraph: {
        title: "WhatsApp Hybrid Bot",
        description: "Enterprise-grade WhatsApp bot management dashboard",
        url: "https://localhost:3003",
        siteName: "WhatsApp Bot",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "WhatsApp Hybrid Bot",
        description: "Enterprise-grade WhatsApp bot management dashboard",
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body
                className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
            >
                {children}
                <Toaster />
            </body>
        </html>
    );
}
