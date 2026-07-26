import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, FileJson2, History, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { ReleaseDownloadAction } from "@/components/releases/download-action";
import { Starfield } from "@/components/starfield";
import { GlassCard, RomBadge, SectionHeader } from "@/components/ui/deadzone";
import { formatReleaseDate } from "@/lib/releases/format";
import { isValidReleaseId } from "@/lib/releases/release-id";
import { getReleaseRegistry } from "@/lib/releases/registry";
import { productionSiteUrl } from "@/lib/site-url";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ releaseId: string }> }): Promise<Metadata> {
    const { releaseId } = await params;
    if (!isValidReleaseId(releaseId)) return { title: "Release Not Found", robots: { index: false, follow: false } };
    const registry = await getReleaseRegistry();
    const release = registry.manifest.releases.find((entry) => entry.releaseId === releaseId);
    if (!release) return { title: "Release Not Found", robots: { index: false, follow: false } };
    const title = `${release.device.name} ${release.style} ${release.versions.deadZone}`;
    const description = `DeadZone release record for ${release.device.name} (${release.device.codename}), ${release.style}, ${release.region}, state ${release.state}.`;
    return {
        title,
        description,
        alternates: { canonical: `/releases/${release.releaseId}` },
        openGraph: { title, description, url: `/releases/${release.releaseId}`, type: "article", publishedTime: release.releasedAt, modifiedTime: release.updatedAt },
    };
}

export default async function ReleaseDetailPage({ params }: { params: Promise<{ releaseId: string }> }) {
    const { releaseId } = await params;
    if (!isValidReleaseId(releaseId)) notFound();
    const registry = await getReleaseRegistry();

    if (registry.manifest.freshness.state === "unavailable") {
        return (
            <main id="main-content" className="page-shell"><Starfield /><Navbar /><section className="px-6 pb-20 pt-36"><div className="mx-auto max-w-4xl"><GlassCard accent="red" className="p-8"><AlertTriangle className="h-8 w-8 text-red-200" /><h1 className="mt-5 text-3xl font-black text-white">Release registry unavailable</h1><p className="mt-3 text-sm leading-7 text-zinc-300">This permalink cannot be resolved safely because no validated live or cached manifest is currently available.</p><Link href="/status" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-white/10 px-4 text-sm font-bold text-white">View public status</Link></GlassCard></div></section><Footer /></main>
        );
    }

    const release = registry.manifest.releases.find((entry) => entry.releaseId === releaseId);
    if (!release) notFound();
    const date = formatReleaseDate(release.releasedAt);
    const prior = release.supersedes ? registry.manifest.releases.find((entry) => entry.releaseId === release.supersedes) : undefined;
    const next = release.supersededBy ? registry.manifest.releases.find((entry) => entry.releaseId === release.supersededBy) : undefined;
    const structuredData = release.state === "published" && release.file ? {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: `DeadZone ${release.style} for ${release.device.name}`,
        softwareVersion: release.versions.deadZone,
        operatingSystem: `Android ${release.versions.android || "Unknown"}`,
        datePublished: release.releasedAt,
        downloadUrl: release.file.downloadUrl,
        url: new URL(`/releases/${release.releaseId}`, productionSiteUrl).toString(),
    } : null;

    return (
        <main id="main-content" className="page-shell">
            <Starfield /><Navbar />
            {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />}
            <section className="px-6 pb-20 pt-36">
                <div className="mx-auto max-w-6xl">
                    <SectionHeader eyebrow="Versioned Release Record" title={`${release.device.name} • ${release.style}`} description={`Stable releaseId: ${release.releaseId}`} />
                    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
                        <GlassCard accent={release.state === "published" ? "cyan" : release.state === "withdrawn" || release.state === "failed" ? "red" : "gold"} className="p-6 md:p-8">
                            <div className="flex flex-wrap gap-2"><RomBadge accent="cyan">{release.device.codename}</RomBadge><RomBadge accent="blue">{release.style}</RomBadge><RomBadge accent="slate">{release.region}</RomBadge><RomBadge accent={release.state === "published" ? "cyan" : "gold"}>{release.state}</RomBadge>{release.recommended && <RomBadge accent="cyan">Recommended</RomBadge>}{release.latest && <RomBadge accent="blue">Latest</RomBadge>}</div>
                            <div className="mt-6 grid gap-3 sm:grid-cols-2">
                                {[['DeadZone version', release.versions.deadZone], ['ROM version', release.versions.rom || 'Not listed'], ['Android', release.versions.android || 'Unknown'], ['HyperOS', release.versions.hyperOs || 'Not listed'], ['Release date', date.absolute], ['Relative date', date.relative]].map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><p className="text-[10px] font-black uppercase tracking-[0.17em] text-zinc-500">{label}</p><p className="mt-2 break-words text-sm font-bold text-white">{value}</p></div>)}
                            </div>
                            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.035] p-5"><h2 className="text-lg font-black text-white">Changelog</h2><p className="mt-2 text-sm leading-7 text-zinc-300">{release.changelog.summary}</p>{release.changelog.sourceUrl && <a href={release.changelog.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex text-sm font-bold text-cyan-200">Open official changelog source</a>}</div>
                            {release.warnings.length > 0 && <div className="mt-6 space-y-3">{release.warnings.map((warning) => <div key={warning.code} className="flex items-start gap-3 rounded-2xl border border-amber-300/15 bg-amber-400/[0.05] p-4"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-200" /><div><p className="text-xs font-black uppercase tracking-[0.14em] text-amber-100">{warning.code}</p><p className="mt-1 text-sm leading-6 text-zinc-300">{warning.message}</p></div></div>)}</div>}
                        </GlassCard>
                        <div className="space-y-6">
                            {release.file ? <ReleaseDownloadAction release={release} /> : <GlassCard accent="gold" className="p-6"><ShieldCheck className="h-7 w-7 text-amber-200" /><h2 className="mt-4 text-xl font-black text-white">No verified public file</h2><p className="mt-3 text-sm leading-7 text-zinc-300">This release record is retained for history and automation, but a download is not exposed until filename, size, SHA256, and trusted HTTPS URL are complete.</p></GlassCard>}
                            <GlassCard accent="blue" className="p-6"><div className="flex items-center gap-3"><History className="h-6 w-6 text-blue-200" /><h2 className="text-xl font-black text-white">Release lineage</h2></div><div className="mt-4 space-y-3 text-sm">{prior ? <Link href={`/releases/${prior.releaseId}`} className="block rounded-xl border border-white/10 p-3 text-cyan-100">Supersedes: {prior.releaseId}</Link> : <p className="text-zinc-400">No prior release is linked.</p>}{next && <Link href={`/releases/${next.releaseId}`} className="block rounded-xl border border-white/10 p-3 text-amber-100">Superseded by: {next.releaseId}</Link>}</div></GlassCard>
                            <a href={`/api/v1/releases/${release.releaseId}`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] text-xs font-black uppercase tracking-[0.14em] text-white"><FileJson2 className="h-4 w-4" /> Release JSON</a>
                            <Link href="/downloads" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] text-xs font-black uppercase tracking-[0.14em] text-white"><ArrowLeft className="h-4 w-4" /> Back to release catalog</Link>
                        </div>
                    </div>
                </div>
            </section><Footer />
        </main>
    );
}
