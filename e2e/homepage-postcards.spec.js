import { test, expect } from "@playwright/test";
import home from "../src/data/home.json" with { type: "json" };

test("postcards follow the pointer, expand, flip and return to the displayed side", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.keyboard.press("Escape");
  const cards = page.locator(".neue-postcard.is-ready .neue-postcard-side");
  const front = cards.first();
  const back = cards.last();
  await front.evaluate((node) => node.scrollIntoView({ block: "center" }));
  await front.hover();
  const cursor = page.locator(".neue-postcard-capsule");
  await expect(cursor).toHaveClass(/is-shown/);
  await expect(cursor).toHaveText("Open postcard");

  const original = await front.boundingBox();
  await front.click();
  const viewer = page.getByRole("dialog", { name: "Front of the postcard" });
  const panel = viewer.locator(".neue-postcard-expanded");
  await expect(viewer).toBeVisible();
  await expect(front).toHaveAttribute("aria-expanded", "true");
  await expect(viewer.getByRole("button", { name: "Close postcard" })).toBeFocused();
  await expect(cursor).not.toHaveClass(/is-shown/);
  await expect
    .poll(async () => (await panel.boundingBox()).width)
    .toBeGreaterThan(original.width * 2);

  await viewer.getByRole("button", { name: "Back side" }).click();
  const backViewer = page.getByRole("dialog", { name: "Back of the postcard" });
  await expect(backViewer.getByRole("img")).toHaveAttribute(
    "aria-label",
    new RegExp(home.sections.postcards.back.missionHeading)
  );
  await expect(front).toHaveAttribute("aria-expanded", "false");
  await expect(back).toHaveAttribute("aria-expanded", "true");
  await expect(backViewer.getByRole("button", { name: "Front side" })).toBeVisible();
  await expect
    .poll(() =>
      backViewer.locator(".neue-postcard-flip").evaluate((node) => {
        const matrix = new DOMMatrix(getComputedStyle(node).transform);
        return matrix.m11;
      })
    )
    .toBeCloseTo(-1, 4);

  await page.keyboard.press("Escape");
  await expect(backViewer).toHaveCount(0);
  await expect(back).toHaveAttribute("aria-expanded", "false");
  await expect(back).toBeFocused();

  await back.press("Enter");
  await expect(backViewer).toBeVisible();
  await backViewer.getByRole("button", { name: "Front side" }).click();
  await expect(viewer).toBeVisible();
  await viewer.getByRole("button", { name: "Close postcard" }).click();
  await expect(viewer).toHaveCount(0);
  await expect(front).toBeFocused();
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
});

test("both postcard sides fit a phone and remain usable with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const back = page.locator(".neue-postcard.is-ready .neue-postcard-side").last();
  await back.click();
  const viewer = page.getByRole("dialog", { name: "Back of the postcard" });
  await expect(viewer).toBeVisible();
  const card = await viewer.locator(".neue-postcard-expanded").boundingBox();
  expect(card.x).toBeGreaterThanOrEqual(0);
  expect(card.x + card.width).toBeLessThanOrEqual(390);
  const next = viewer.getByRole("button", { name: "Front side" });
  await next.click();
  const front = page.getByRole("dialog", { name: "Front of the postcard" });
  await expect(front).toBeVisible();
  await expect(front.locator(".neue-postcard-flip")).toHaveCSS("transition-duration", "0s");
  await front.getByRole("button", { name: "Close postcard" }).click();
  await expect(front).toHaveCount(0);
  await expect(page.locator(".neue-postcard-side").first()).toBeFocused();
});
