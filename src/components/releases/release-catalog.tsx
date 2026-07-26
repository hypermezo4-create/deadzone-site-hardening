import Link from "next/link";
import { Download, FileJson2, Search } from "lucide-react";
import { ReleaseCard } from "@/components/releases/release-card";
import { GlassCard, RomBadge, SectionHeader } from "@/components/ui/deadzone";
import type { ReleaseManifest, ReleaseQuery } from "@/lib/releases/model";

export function ReleaseCatalog({ manifest, releases, query }: { manifest: ReleaseManifest; releases: ReleaseManifest["releases"]; query: ReleaseQuery }) {
    const regions = Array.from(new Set(manifest.releases.map((release) => release.region))).sort();

    return (
        <section className="mb-14" aria-labelledby="release-catalog-title">
            <SectionHeader
                eyebrow="Release Intelligence"
                title="Latest DeadZone releases and release history"
                description="Search deterministic release records by device, style, region, publication state, and version. A release is only recommended when its public file and SHA256 metadata are complete."
            />

            <GlassCard accent={manifest.freshness.state === "fresh" ? "cyan" : manifest.freshness.state === "stale" ? "gold" : "red"} className="mb-6 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap gap-2">
                            <RomBadge accent={manifest.freshness.state === "fresh" ? "cyan" : manifest.freshness.state === "stale" ? "gold" : "red"}>{manifest.freshness.state}</RomBadge>
                            <RomBadge accent="slate">Manifest {manifest.schemaVersion}</RomBadge>
                        </div>
                        <p className="mt-3 text-sm leading-6 text-zinc-300">
                            {manifest.freshness.state === "fresh"
                                ? `${manifest.stats.total} validated release records; ${manifest.stats.published} published and ${manifest.stats.processing} processing.`
                                : manifest.freshness.state === "stale"
                                    ? "The live source is unavailable. This view is explicitly serving the last known-good validated manifest."
                                    : "The release registry is unavailable and no cached validated manifest can be served."}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link href="/api/v1/releases" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-xs font-bold text-white"><FileJson2 className="h-4 w-4" /> JSON manifest</Link>
                        <a href="/releases.xml" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-xs font-bold text-white"><Download className="h-4 w-4" /> RSS feed</a>
                    </div>
                </div>
            </GlassCard>

            <form method="get" action="/downloads" className="mb-7 grid gap-3 rounded-[1.5rem] border border-white/10 bg-white/[0.035] p-4 md:grid-cols-2 xl:grid-cols-6">
                <label className="relative xl:col-span-2">
                    <span className="sr-only">Search releases</span>
                    <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input name="search" defaultValue={query.search} placeholder="Device, codename, version..." className="min-h-12 w-full rounded-xl border border-white/10 bg-black/20 pl-11 pr-4 text-sm text-white outline-none focus:border-cyan-300/40" />
                </label>
                <select name="style" defaultValue={query.style || ""} aria-label="Release style" className="min-h-12 rounded-xl border border-white/10 bg-[#080d14] px-3 text-sm text-white">
                    <option value="">All styles</option><option>Lite</option><option>GamingPlus</option><option>Legend</option><option>Ninja</option>
                </select>
                <select name="region" defaultValue={query.region || ""} aria-label="Release region" className="min-h-12 rounded-xl border border-white/10 bg-[#080d14] px-3 text-sm text-white">
                    <option value="">All regions</option>{regions.map((region) => <option key={region} value={region}>{region}</option>)}
                </select>
                <select name="state" defaultValue={query.state || ""} aria-label="Release state" className="min-h-12 rounded-xl border border-white/10 bg-[#080d14] px-3 text-sm text-white">
                    <option value="">All states</option><option value="published">Published</option><option value="processing">Processing</option><option value="superseded">Superseded</option><option value="withdrawn">Withdrawn</option><option value="failed">Failed</option>
                </select>
                <select name="sort" defaultValue={query.sort || "newest"} aria-label="Release sort order" className="min-h-12 rounded-xl border border-white/10 bg-[#080d14] px-3 text-sm text-white">
                    <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="device">Device</option>
                </select>
                <button className="min-h-12 rounded-xl bg-cyan-400 px-4 text-xs font-black uppercase tracking-[0.14em] text-slate-950 xl:col-start-6">Apply filters</button>
            </form>

            {releases.length ? (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{releases.slice(0, 24).map((release) => <ReleaseCard key={release.releaseId} release={release} />)}</div>
            ) : (
                <GlassCard accent="slate" className="p-9 text-center">
                    <h3 id="release-catalog-title" className="text-xl font-black text-white">No release records match these filters.</h3>
                    <p className="mt-3 text-sm text-zinc-400">Clear the filters or check the public manifest freshness state above.</p>
                </GlassCard>
            )}
        </section>
    );
}
