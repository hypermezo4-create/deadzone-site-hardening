import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { productionSiteUrl } from "@/lib/site-url";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const siteTitle = "DeadZone | Premium HyperOS ROM Builds by MEZO";
const siteDescription =
    "DeadZone is a HyperOS ROM project by Mohammed MEZO, offering DeadZone Lite public builds and premium GamingPlus, Legend, and Ninja experiences for supported Xiaomi devices.";

export const metadata: Metadata = {
    metadataBase: productionSiteUrl,
    title: { default: siteTitle, template: "%s | DeadZone" },
    description: siteDescription,
    applicationName: "DeadZone",
    openGraph: {
        title: siteTitle,
        description: siteDescription,
        siteName: "DeadZone",
        type: "website",
        locale: "en_US",
        url: productionSiteUrl,
    },
    twitter: {
        card: "summary_large_image",
        title: siteTitle,
        description: siteDescription,
    },
    icons: {
        icon: "/icon.svg",
        shortcut: "/icon.svg",
        apple: "/icon.svg",
    },
};

export const viewport: Viewport = {
    themeColor: "#02050a",
    colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`${inter.variable} ${spaceGrotesk.variable} antialiased selection:bg-cyan-400/30`}>
                <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
                    <a
                        href="#main-content"
                        className="sr-only z-[2000] rounded-lg bg-cyan-300 px-4 py-2 font-bold text-slate-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
                    >
                        Skip to content
                    </a>
                    <div className="fixed inset-0 -z-10 bg-mesh" aria-hidden="true" />
                    {children}
                </ThemeProvider>
            </body>
        </html>
    );
}
