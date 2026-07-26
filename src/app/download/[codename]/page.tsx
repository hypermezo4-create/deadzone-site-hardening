import { redirect } from "next/navigation";

export default async function LegacyDeviceDownloadPage({ params }: { params: Promise<{ codename: string }> }) {
    const { codename } = await params;
    redirect(`/downloads/${codename.trim().toLowerCase()}`);
}
