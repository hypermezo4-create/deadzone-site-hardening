import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Clock3, ShieldCheck } from "lucide-react";
import { GlassCard, RomBadge } from "@/components/ui/deadzone";
import { formatReleaseDate, isNewRelease } from "@/lib/releases/format";
import type { DeadZoneRelease } from "@/lib/releases/model";
import type { AccentColor } from "@/types";

function stateAccent(state: DeadZoneRelease["state"]): AccentColor {
    if (state === "published") return "cyan";
    if (state === "processing" || state === "draft") return "gold";
    if (state === "withdrawn" || state === "failed") return "red";
    return "slate";
}

export function ReleaseCard({ release, compact = false }: { release: DeadZoneRelease; compact?: boolean }) {
    const date = formatReleaseDate(release.releasedAt);
    const blocking = release.warnings.some((warning) => warning.severity === "blocking");

    return (
        <GlassCard accent={stateAccent(release.state)} className="h-full p-5 md:p-6">
            <div className="flex flex-wrap items-center gap-2">
                <RomBadge accent={stateAccent(release.state)}>{release.state}</RomBadge>
                <RomBadge accent={release.style === "Lite" ? "cyan" : release.style === "GamingPlus" ? "blue" : release.style === "Legend" ? "gold" : "magenta"}>{release.style}</RomBadge>
                {release.latest && <RomBadge accent="blue">Latest</RomBadge>}
                {release.recommended && <RomBadge accent="cyan">Recommended</RomBadge>}
                {isNewRelease(release.releasedAt) && <RomBadge accent="magenta">New</RomBadge>}
            </div>

            <h3 className="mt-5 text-xl font-black text-white">{release.device.name}</h3>
            <p className="mt-1 font-mono text-xs uppercase tracking-[0.18em] text-cyan-200">{release.device.codename}</p>

            <div className={`mt-5 grid gap-3 ${compact ? "grid-cols-2" : "sm:grid-cols-2"}`}>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                    <p className="text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">DeadZone</p>
                    <p className="mt-1 text-sm font-bold text-white">{release.versions.deadZone}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                    <p className="text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">Region</p>
                    <p className="mt-1 text-sm font-bold text-white">{release.region}</p>
                </div>
                {!compact && (
                    <>
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">ROM</p>
                            <p className="mt-1 break-words text-sm font-bold text-white">{release.versions.rom || "Not listed"}</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">Release date</p>
                            <p className="mt-1 text-sm font-bold text-white" title={date.absolute}>{date.relative}</p>
                            <p className="mt-1 text-xs text-zinc-500">{date.absolute}</p>
                        </div>
                    </>
                )}
            </div>

            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                {release.recommended ? <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-cyan-200" /> : blocking ? <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-200" /> : release.file ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-200" /> : <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-zinc-400" />}
                <p className="text-sm leading-6 text-zinc-300">
                    {release.recommended
                        ? "This is the current recommended release for its device, style, and region."
                        : blocking
                            ? "Publication is blocked until complete integrity metadata is available."
                            : release.file
                                ? "A complete public file and SHA256 are available."
                                : "This release record is visible, but no verified public file is available."}
                </p>
            </div>

            <Link
                href={`/releases/${release.releaseId}`}
                className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-cyan-300/20 bg-cyan-400/10 px-4 text-xs font-black uppercase tracking-[0.14em] text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-400/15"
            >
                View release record <ArrowRight className="h-4 w-4" />
            </Link>
        </GlassCard>
    );
}
