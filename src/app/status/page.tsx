import type { Metadata } from "next";
import { Activity, Database, MessageCircle, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Starfield } from "@/components/starfield";
import { PremiumButton } from "@/components/ui/premium-button";
import { GlassCard, RomBadge, SectionHeader } from "@/components/ui/deadzone";
import { officialLinks } from "@/lib/links";
import { getPublicHealth, type PublicServiceState } from "@/lib/releases/health";
import type { AccentColor } from "@/types";

export const revalidate = 60;

export const metadata: Metadata = {
    title: "Public Status",
    description: "Observable DeadZone website and release-registry status with explicit freshness and monitoring boundaries.",
    alternates: { canonical: "/status" },
};

function stateAccent(state: PublicServiceState): AccentColor {
    if (state === "operational") return "cyan";
    if (state === "degraded") return "gold";
    if (state === "unavailable") return "red";
    return "slate";
}

export default async function StatusPage() {
    const health = await getPublicHealth();

    return (
        <main id="main-content" className="page-shell">
            <Starfield /><Navbar />
            <section className="px-6 pb-20 pt-36">
                <div className="mx-auto max-w-7xl">
                    <SectionHeader eyebrow="Public Status v2" title="DeadZone service and release freshness" description="Only directly observable signals are reported. Unknown private services remain explicitly not monitored." align="center" />

                    <GlassCard accent={health.status === "operational" ? "cyan" : health.status === "degraded" ? "gold" : "red"} className="mb-6 p-6">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div><RomBadge accent={health.status === "operational" ? "cyan" : health.status === "degraded" ? "gold" : "red"}>{health.status}</RomBadge><h2 className="mt-4 text-2xl font-black text-white">Public health summary</h2><p className="mt-2 text-sm text-zinc-300">Generated {new Date(health.generatedAt).toLocaleString("en", { timeZone: "UTC" })} UTC in {health.durationMs} ms.</p></div>
                            <a href="/api/health" className="inline-flex min-h-11 items-center rounded-xl border border-white/10 bg-white/[0.04] px-4 text-xs font-black uppercase tracking-[0.14em] text-white">Open health JSON</a>
                        </div>
                    </GlassCard>

                    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {health.services.map((service) => (
                            <GlassCard key={service.id} accent={stateAccent(service.state)} className="h-full p-6">
                                <RomBadge accent={stateAccent(service.state)}>{service.state}</RomBadge>
                                {service.id === "release-registry" ? <Database className="mt-6 h-8 w-8 text-white" /> : service.id === "website" ? <Activity className="mt-6 h-8 w-8 text-white" /> : <ShieldCheck className="mt-6 h-8 w-8 text-white" />}
                                <h2 className="mt-4 text-2xl font-black text-white">{service.label}</h2>
                                <p className="mt-3 text-sm leading-7 text-zinc-300">{service.detail}</p>
                            </GlassCard>
                        ))}
                    </div>

                    <GlassCard accent="blue" className="mt-8 p-7 md:p-9">
                        <h2 className="text-3xl font-black text-white">Release registry diagnostics</h2>
                        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-zinc-500">Schema</p><p className="mt-2 font-bold text-white">{health.releaseRegistry.schemaVersion}</p></div>
                            <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-zinc-500">Freshness</p><p className="mt-2 font-bold text-white">{health.releaseRegistry.freshness.state}</p></div>
                            <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-zinc-500">Records</p><p className="mt-2 font-bold text-white">{health.releaseRegistry.stats.total}</p></div>
                            <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-zinc-500">Published</p><p className="mt-2 font-bold text-white">{health.releaseRegistry.stats.published}</p></div>
                        </div>
                        <div className="mt-6 flex flex-col gap-3 sm:flex-row"><PremiumButton href={officialLinks.contactMezo} external icon={<MessageCircle className="h-4 w-4" />} className="text-xs">Contact MEZO</PremiumButton><PremiumButton href="/contact" variant="secondary" icon={<Activity className="h-4 w-4" />} className="text-xs">Support Template</PremiumButton></div>
                    </GlassCard>
                </div>
            </section><Footer />
        </main>
    );
}
