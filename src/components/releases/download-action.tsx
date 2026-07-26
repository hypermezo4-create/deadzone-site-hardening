"use client";

import { useState } from "react";
import { Check, Copy, Download, ShieldCheck } from "lucide-react";
import type { DeadZoneRelease } from "@/lib/releases/model";

export function ReleaseDownloadAction({ release }: { release: DeadZoneRelease }) {
    const [confirmed, setConfirmed] = useState(false);
    const [copied, setCopied] = useState(false);
    if (!release.file || release.state !== "published") return null;

    async function copySha() {
        await navigator.clipboard.writeText(release.file!.sha256);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    }

    return (
        <div className="rounded-[1.5rem] border border-cyan-300/20 bg-cyan-400/[0.06] p-5">
            <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-cyan-200" />
                <div>
                    <h2 className="text-xl font-black text-white">Download safety checkpoint</h2>
                    <p className="mt-2 text-sm leading-7 text-zinc-300">Confirm that the target codename is <span className="font-mono font-bold text-white">{release.device.codename}</span>, then verify the downloaded ZIP against the SHA256 below.</p>
                </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4">
                <p className="break-all font-mono text-xs text-cyan-100">{release.file.sha256}</p>
                <button type="button" onClick={copySha} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-xs font-bold text-white">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "SHA256 copied" : "Copy SHA256"}
                </button>
            </div>

            <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-6 text-zinc-300">
                <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-1 h-4 w-4 accent-cyan-300" />
                I confirmed the device codename, filename, and release region.
            </label>

            <a
                href={confirmed ? release.file.downloadUrl : undefined}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!confirmed}
                className={`mt-5 flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-xs font-black uppercase tracking-[0.16em] transition ${confirmed ? "bg-cyan-400 text-slate-950 hover:bg-cyan-300" : "cursor-not-allowed bg-white/10 text-zinc-500"}`}
                onClick={(event) => { if (!confirmed) event.preventDefault(); }}
            >
                <Download className="h-4 w-4" /> Open verified download host
            </a>
        </div>
    );
}
