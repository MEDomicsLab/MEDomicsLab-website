import { expect, test } from "@playwright/test";
import { posters } from "../src/pages/PostersPage/posters.js";

const showcase = "/publications/posters/2026-ri-muhc-provost.pdf";
const horizons = "/publications/posters/2026-ctr-horizons-duran.pdf";

const posterIndex = (pdf) => posters.findIndex((poster) => poster.pdf === pdf);

async function openGallery(page) {
  await page.goto("/community/posters");
  const dock = page.locator(".poster-dock");
  await expect(dock).toBeVisible();
  await expect(dock).toHaveCSS("opacity", "1");
}

async function centerPoster(page, pdf) {
  const index = posterIndex(pdf);
  const piece = page.locator(".poster-piece").nth(index);
  await piece.evaluate((element) => {
    const scroller = element.closest(".poster-scroller");
    scroller.scrollLeft = element.offsetLeft + (element.offsetWidth - scroller.clientWidth) / 2;
  });
  await expect(page.getByRole("scrollbar")).toHaveAccessibleName(
    `Poster ${index + 1} of ${posters.length}, ${posters[index].dateLabel}`
  );
  return piece;
}

test("room lighting defaults to dark and stays local to the gallery", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await openGallery(page);
  const room = page.locator(".poster-gallery");
  const light = page.getByRole("button", { name: "Switch to light room" });
  await expect(room).toHaveCSS("background-color", "rgb(26, 26, 26)");
  const finish = (el) => {
    const rails = ["::before", "::after"].map((side) => {
      const style = getComputedStyle(el, side);
      return [style.backgroundColor, style.backgroundImage, style.borderColor, style.boxShadow];
    });
    return [...rails, getComputedStyle(el.querySelector("img")).boxShadow];
  };
  const frame = page.locator(".poster-frame").nth(1);
  const black = await frame.evaluate(finish);
  expect(black[0][0]).toBe("rgb(25, 23, 21)");
  await expect(light).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Next poster" }).click();
  const bar = page.getByRole("scrollbar");
  await expect(bar).toHaveText(posters[1].dateLabel);
  await light.click();
  await expect(room).toHaveCSS("color-scheme", "light");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await expect(bar).toHaveText(posters[1].dateLabel);
  expect(await frame.evaluate(finish)).toEqual(black);
  await frame.click();
  expect(await page.locator(".poster-zoom-print").evaluate(finish)).toEqual(black);
  await expect(page.locator(".poster-zoom-background")).toHaveCSS("color-scheme", "light");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Switch to dark room" }).click();
  await expect(room).toHaveCSS("color-scheme", "dark");
  expect(await frame.evaluate(finish)).toEqual(black);
  await expect(bar).toHaveText(posters[1].dateLabel);
});

test("dimming the room fades in the picture lights without dimming the print", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openGallery(page);
  const beam = page.locator(".poster-beam").first();
  await page.getByRole("button", { name: "Switch to light room" }).click();
  await expect(beam).toHaveCSS("opacity", "0");
  await page.emulateMedia({ reducedMotion: "no-preference" });

  const room = page.locator(".poster-gallery");
  const lightWall = await room.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.getByRole("button", { name: "Switch to dark room" }).click();
  const midpoint = await room.evaluate((el) => {
    const lamp = el.querySelector(".poster-beam");
    for (const node of [el, lamp]) {
      for (const animation of node.getAnimations()) {
        animation.currentTime = animation.effect.getTiming().duration / 2;
      }
    }
    return {
      beam: Number(getComputedStyle(lamp).opacity),
      wall: getComputedStyle(el).backgroundColor,
      print: getComputedStyle(el.querySelector(".poster-frame img")).opacity,
    };
  });
  expect(midpoint.beam).toBeGreaterThan(0);
  expect(midpoint.beam).toBeLessThan(1);
  expect(midpoint.wall).not.toBe(lightWall);
  expect(midpoint.print).toBe("1");
  await expect(beam).toHaveCSS("opacity", "1");
  await expect(room).not.toHaveCSS("background-color", midpoint.wall);
});

test("the wall follows both wheel axes and the date handle can be dragged", async ({ page }) => {
  await openGallery(page);
  const bar = page.getByRole("scrollbar");
  const previous = page.getByRole("button", { name: "Previous poster" });
  const next = page.getByRole("button", { name: "Next poster" });
  await expect(previous).toBeDisabled();
  await expect(bar).toHaveText(posters[0].dateLabel);
  await page.mouse.move(620, 360);
  const distance = await page
    .locator(".poster-piece")
    .evaluateAll(([first, second]) =>
      Math.round(
        second.offsetLeft + second.offsetWidth / 2 - first.offsetLeft - first.offsetWidth / 2
      )
    );
  await page.mouse.wheel(0, distance);
  await expect(bar).toHaveAccessibleName(`Poster 2 of ${posters.length}, ${posters[1].dateLabel}`);
  await page.mouse.wheel(-distance, 0);
  await expect(bar).toHaveText(posters[0].dateLabel);
  await expect
    .poll(() => page.locator("#posters-scroller").evaluate((el) => el.scrollLeft))
    .toBe(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const box = await bar.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const stretch = () =>
    bar
      .locator(".evcal-bar-handle")
      .evaluate((el) => new DOMMatrix(getComputedStyle(el, "::before").transform).a);
  await expect.poll(stretch).toBeGreaterThan(1.05);
  await page.mouse.move(box.x + 450, box.y + box.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect.poll(stretch).toBe(1);
  await expect(next).toBeDisabled();
  await expect(bar).toHaveText(posters.at(-1).dateLabel);
  await bar.press("Home");
  await expect(previous).toBeDisabled();
});

test("each framed poster has a working PDF and only verified events have labels", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 720 });
  await openGallery(page);
  const frames = page.locator(".poster-piece");
  await expect(frames).toHaveCount(posters.length);
  for (const [i, poster] of posters.entries()) {
    const frame = frames.nth(i);
    if (i) await page.getByRole("button", { name: "Next poster" }).click();
    await expect(page.getByRole("scrollbar")).toHaveAccessibleName(
      `Poster ${i + 1} of ${posters.length}, ${poster.dateLabel}`
    );
    await expect(frame.locator(".poster-frame img")).toBeInViewport({ ratio: 0.99 });
    await expect
      .poll(() => frame.locator(".poster-frame img").evaluate((el) => el.naturalWidth))
      .toBe(poster.width);
    await expect(page.getByRole("scrollbar")).toHaveText(poster.dateLabel);
    expect(poster.dateLabel).not.toContain("PDF");
    if (i) expect(posters[i - 1].date >= poster.date).toBe(true);
    const label = frame.locator(".poster-label");
    if (poster.venue) {
      await expect(label).toContainText(poster.venue);
      await expect(label).toContainText(poster.dateLabel);
    } else await expect(label).toHaveCount(0);
    const link = frame.locator("a[download]");
    await expect(link).toHaveText("Download");
    await expect(link).toBeInViewport({ ratio: 0.99 });
    await expect(link).toHaveAttribute("href", poster.pdf);
    const response = await request.head(poster.pdf);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
  }
  const download = page.waitForEvent("download");
  await frames.last().locator("a[download]").click();
  expect((await download).suggestedFilename()).toBe(posters.at(-1).pdf.split("/").pop());
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("scrollbar")).toHaveAccessibleName(
    new RegExp(`Poster ${posters.length - 1} of`)
  );
});

test("calendar avatars spread to reveal individual poster profile links", async ({ page }) => {
  await openGallery(page);
  const piece = await centerPoster(page, showcase);
  const stack = piece.locator(".poster-members");
  const members = stack.locator(".poster-member");
  const first = members.first();
  const second = members.nth(1);
  await expect(stack.locator(".evcal-bubble")).toHaveCount(2);
  await expect(first).toHaveAccessibleName("Simon Provost");
  const right = await first.evaluate((el) => el.getBoundingClientRect().right);
  const secondLeft = async () => (await second.boundingBox()).x;
  expect(await secondLeft()).toBeLessThan(right);
  await first.hover();
  await expect.poll(secondLeft).toBeGreaterThan(right);
  const name = stack.locator(".poster-member-name");
  await expect(name).toHaveText("Simon Provost");
  const download = await piece.locator(".poster-download").boundingBox();
  expect((await name.boundingBox()).y).toBeGreaterThan(download.y + download.height);
  await second.hover();
  await expect(name).toHaveText("Martin Vallières");
  await page.mouse.move(10, 10);
  await expect.poll(secondLeft).toBeLessThan(right);
  await first.focus();
  await expect.poll(secondLeft).toBeGreaterThan(right);
  await page.keyboard.press("Tab");
  await expect(name).toHaveText("Martin Vallières");
  await second.click();
  await expect(page).toHaveURL("/team/martin-vallieres");
});

test("zoom moves into the selected poster and returns to the same wall position", async ({
  page,
}) => {
  await openGallery(page);
  const piece = await centerPoster(page, showcase);
  const source = piece.locator(".poster-frame");
  const original = await source.boundingBox();
  await source.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const print = dialog.getByRole("button", { name: "Magnify poster" });
  await expect
    .poll(async () => (await print.boundingBox()).width)
    .toBeGreaterThan(original.width * 1.5);
  await expect(dialog.locator("a[download]")).toHaveAttribute("href", showcase);
  await print.click();
  await expect(print).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await print.boundingBox()).width).toBeGreaterThan(1200);
  const view = dialog.locator(".poster-zoom-view");
  await view.evaluate((el) => el.scrollTo(90, 145));
  const wallGrain = await source.evaluate((el) => getComputedStyle(el, "::before").backgroundImage);
  expect(wallGrain).toContain("repeating-linear-gradient");
  expect(await print.evaluate((el) => getComputedStyle(el, "::before").backgroundImage)).toBe(
    wallGrain
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveAttribute("data-closing", "");
  await expect.poll(async () => (await print.boundingBox())?.width).toBeLessThan(1000);
  await expect(dialog).toHaveCount(0);
  await expect(source).toBeFocused();
  expect((await source.boundingBox()).x).toBeCloseTo(original.x, 0);
});

test("poster credits include team coauthors, alumni and external names", async ({ page }) => {
  await openGallery(page);
  const frames = page.locator(".poster-piece");
  const profiles = (pdf) =>
    frames
      .nth(posterIndex(pdf))
      .locator(".poster-member")
      .evaluateAll((links) => links.map((link) => link.pathname));
  const rsn = "/publications/posters/2026-rsn-sahbi.pdf";
  const radiomics = "/publications/posters/2022-radiomique-allaire.pdf";
  expect(await profiles(showcase)).toEqual(["/team/simon-provost", "/team/martin-vallieres"]);
  expect(await profiles(rsn)).toEqual([
    "/team/ouael-nedjem-eddine-sahbi",
    "/team/hithem-lamri",
    "/team/martin-vallieres",
  ]);
  await expect(frames.nth(posterIndex(rsn))).toContainText("Bessam Abdulrazak");
  expect(await profiles(radiomics)).toEqual(["/team/andreanne-allaire", "/team/martin-vallieres"]);
  await expect(frames.nth(posterIndex(radiomics))).toContainText("Yannick Lemaréchal");
  await expect(frames.nth(posterIndex(radiomics))).toContainText("Philippe Després");
  await frames.first().locator(".poster-frame").hover();
  await expect(page.locator(".neue-postcard-capsule.is-shown")).toHaveText("Open poster");
});

test("the viewer zooms, pans and fits, with poster navigation confined to the wall", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openGallery(page);
  const poster = posters[posterIndex(horizons)];
  const piece = await centerPoster(page, horizons);
  const source = piece.locator(".poster-frame");
  await source.click();
  const dialog = page.getByRole("dialog");
  const tool = (name) => dialog.getByRole("button", { name, exact: true });
  await expect(tool("Next poster")).toHaveCount(0);
  await expect(tool("Previous poster")).toHaveCount(0);
  await expect(dialog).toHaveAccessibleName(poster.title);
  await expect(dialog.locator("a[download]")).toHaveAttribute("href", poster.pdf);
  const print = dialog.locator(".poster-zoom-print");
  const fit = await print.boundingBox();
  await tool("Zoom in").click();
  expect((await print.boundingBox()).width).toBeGreaterThan(fit.width);
  const view = dialog.locator(".poster-zoom-view");
  const before = await view.evaluate((el) => el.scrollTop);
  await page.mouse.move(620, 350);
  await page.mouse.down();
  await page.mouse.move(620, 300, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => view.evaluate((el) => el.scrollTop)).toBeGreaterThan(before);
  await tool("Zoom in").click();
  await tool("Zoom out").click();
  await tool("Fit poster").click();
  expect((await print.boundingBox()).width).toBeCloseTo(fit.width, 0);
  await page.keyboard.press("ArrowLeft");
  await expect(dialog).toHaveAccessibleName(poster.title);
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toHaveAccessibleName(poster.title);
  await tool("Close poster").click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("scrollbar")).toHaveText(poster.dateLabel);
  await expect(source).toBeFocused();
});
