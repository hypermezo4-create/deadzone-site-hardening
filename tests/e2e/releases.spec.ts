import { expect, test } from "@playwright/test";

test("release-first download journey keeps URL filters", async ({ page }) => {
    await page.goto("/downloads");
    await expect(page.getByRole("heading", { name: /Latest DeadZone releases/i })).toBeVisible();
    await page.getByLabel("Release style").selectOption("Lite");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page).toHaveURL(/style=Lite/);
    await expect(page.getByText("Manifest 1.0.0")).toBeVisible();
});

test("device page exposes release history", async ({ page }) => {
    const response = await page.request.get("/api/v1/releases?limit=1");
    const payload = await response.json();
    test.skip(!payload.data?.releases?.length, "No release records available");
    const release = payload.data.releases[0];
    await page.goto(`/downloads/${release.device.codename}`);
    await expect(page.getByRole("heading", { name: "Versioned DeadZone release records" })).toBeVisible();
});

test("release permalink and JSON agree", async ({ page }) => {
    const response = await page.request.get("/api/v1/releases?limit=1");
    const payload = await response.json();
    test.skip(!payload.data?.releases?.length, "No release records available");
    const release = payload.data.releases[0];
    await page.goto(`/releases/${release.releaseId}`);
    await expect(page.getByText(release.releaseId, { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Release JSON" })).toHaveAttribute("href", `/api/v1/releases/${release.releaseId}`);
});

test("status page and health API expose freshness without private endpoints", async ({ page }) => {
    await page.goto("/status");
    await expect(page.getByRole("heading", { name: "DeadZone service and release freshness" })).toBeVisible();
    const response = await page.request.get("/api/health");
    expect([200, 503]).toContain(response.status());
    const payload = await response.json();
    expect(payload.releaseRegistry.freshness.state).toMatch(/fresh|stale|unavailable/);
    expect(JSON.stringify(payload.services)).not.toMatch(/https?:\/\//);
});

test("keyboard users can reach the skip link", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
});
