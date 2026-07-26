import type { Metadata } from "next";
import { Activity, Database, MessageCircle, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Starfield } from "@/components/starfield";
import { PremiumButton } from "@/components/ui/premium-button";
import { GlassCard, RomBadge, SectionHeader } from "@/components/ui/deadzone";
import { resolveWebsiteBuilds } from "@/lib/builds";
import { officialLinks } from "@/lib/links";

export const revalidate = 300;

export const metadata: Metadata = {
    title: "Public Status",
    description: "Check the currently observable DeadZone public catalog status and official support routes.",
    alternates: { canonical: "/status" },
};

export default async function StatusPage() {
    const catalog = await resolveWebsiteBuilds();
    const catalogStatus = catalog.ok ? "Operational" : catalog.source === "fallback" ? "Degraded" : "Unavailable";
    const catalogAccent = catalog.ok ? "cyan" : catalog.source === "fallback" ? "gold" : "red";
    const publishedFiles = catalog.builds.filter((build) => build.downloadUrl && build.sha256 && build.fileSize && build.filename).length;

    return (
        <main id="main-content" className="page-shell">
            <Starfield />
            <Navbar />

            <section className="px-6 pb-20 pt-36">
                <div className="mx-auto max-w-7xl">
                    <SectionHeader
                        eyebrow="Public Status"
                        title="DeadZone service visibility"
                        description="This page reports only signals the website can verify directly. Services without a public health endpoint are not labeled online."
                        align="center"
                    />

                    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                        <GlassCard accent={catalogAccent} className="h-full p-6">
                            <RomBadge accent={catalogAccent}>{catalogStatus}</RomBadge>
                            <Database className="mt-6 h-8 w-8 text-white" />
                            <h2 className="mt-4 text-2xl font-black text-white">Public build catalog</h2>
                            <p className="mt-3 text-sm leading-7 text-zinc-300">
                                {catalog.ok
                                    ? `${catalog.builds.length} validated build records are visible; ${publishedFiles} include complete public download metadata.`
                                    : "The website could not validate the live upstream catalog. No download availability should be inferred from this state."}
                            </p>
                        </GlassCard>

                        <GlassCard accent="slate" className="h-full p-6">
                            <RomBadge accent="slate">Not publicly monitored</RomBadge>
                            <Activity className="mt-6 h-8 w-8 text-white" />
                            <h2 className="mt-4 text-2xl font-black text-white">Build worker and Telegram automation</h2>
                            <p className="mt-3 text-sm leading-7 text-zinc-300">
                                These services do not currently expose a trusted public health endpoint to the website, so this page does not claim they are online.
                            </p>
                        </GlassCard>

                        <GlassCard accent="blue" className="h-full p-6">
                            <RomBadge accent="blue">Official route</RomBadge>
                            <ShieldCheck className="mt-6 h-8 w-8 text-white" />
                            <h2 className="mt-4 text-2xl font-black text-white">Support and reporting</h2>
                            <p className="mt-3 text-sm leading-7 text-zinc-300">
                                Report issues through MEZO and include the device, codename, ROM version, Android version, DeadZone style, and exact failure details.
                            </p>
                        </GlassCard>
                    </div>

                    <GlassCard accent="blue" className="mt-8 p-7 md:p-9">
                        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                            <div className="max-w-3xl">
                                <h2 className="text-3xl font-black text-white">Need help with a build or download?</h2>
                                <p className="mt-4 text-sm leading-7 text-zinc-300">Use the official support route and provide enough evidence to reproduce the issue.</p>
                            </div>
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <PremiumButton href={officialLinks.contactMezo} external icon={<MessageCircle className="h-4 w-4" />} className="text-xs">
                                    Contact MEZO
                                </PremiumButton>
                                <PremiumButton href="/contact" variant="secondary" icon={<Activity className="h-4 w-4" />} className="text-xs">
                                    Support Template
                                </PremiumButton>
                            </div>
                        </div>
                    </GlassCard>
                </div>
            </section>

            <Footer />
        </main>
    );
}
