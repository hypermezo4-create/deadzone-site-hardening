const baseUrl = (process.argv[2] || process.env.BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");

async function main() {
    const response = await fetch(`${baseUrl}/status`);
    if (!response.ok) throw new Error(`/status returned ${response.status}`);
    const html = await response.text();

    const expected = [
        "DeadZone service visibility",
        "Public build catalog",
        "Build worker and Telegram automation",
        "Not publicly monitored",
        "Support and reporting",
        "Contact MEZO",
        'href="/contact"',
        "Support Template",
    ];
    for (const item of expected) {
        if (!html.includes(item)) throw new Error(`/status is missing expected content: ${item}`);
    }
    if (html.includes("All systems operational") || html.includes("Telegram Bot Online")) {
        throw new Error("/status contains an unverified availability claim");
    }
    console.log("PASS /status truthful service states");
}

main().catch((error) => {
    console.error(`FAIL ${error.message}`);
    process.exit(1);
});
