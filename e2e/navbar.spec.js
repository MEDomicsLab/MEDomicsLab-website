import { expect, test } from "@playwright/test";

const mainLinks = [
  ["Home", "/"],
  ["Vision", "/vision"],
  ["Research", "/research"],
  ["Team", "/team"],
  ["Publications", "/publications"],
];

const communityLinks = [
  ["News", "/community/news"],
  ["Events", "/community/events"],
  ["Posters", "/community/posters"],
  ["Courses", "/community/courses"],
];

test.describe("main navigation", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("renders the configured primary links and keeps the bar fixed while scrolling", async ({
    page,
  }) => {
    await page.goto("/");

    const navigation = page.getByRole("navigation", { name: "Main navigation" });
    await expect(navigation).toBeVisible();

    for (const [label, href] of mainLinks) {
      await expect(navigation.getByRole("link", { name: label })).toHaveAttribute("href", href);
    }

    await navigation.getByRole("link", { name: "Research" }).hover();
    await expect(navigation.locator('[data-slot="motion-highlight"]')).toBeVisible();
    await page.mouse.move(0, 200);
    await expect.poll(async () => (await navigation.boundingBox())?.y).toBeCloseTo(30, 1);

    const navBox = await navigation.boundingBox();
    expect(navBox).not.toBeNull();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(async () => (await navigation.boundingBox())?.y).toBeCloseTo(navBox.y, 1);
  });

  test("navigates via primary links and exposes the current page", async ({ page }) => {
    await page.goto("/");

    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Team" })
      .click();
    await expect(page).toHaveURL(/\/team$/);

    const teamLink = page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Team" });
    await expect(teamLink).toHaveClass(/text-primary/);
    await expect(teamLink.locator("span")).toBeVisible();
  });

  test("phones swap the link bar for a menu holding every link and both shortcuts", async ({
    page,
  }) => {
    for (const width of [320, 375, 390, 414, 430]) {
      await page.setViewportSize({ width, height: 667 });
      await page.goto("/");

      await page.evaluate(() => document.fonts.ready);

      const toggle = page.getByRole("button", { name: "Open menu" });
      const brand = page.getByRole("link", { name: "MEDomicsLab homepage", exact: true });
      await expect(toggle).toBeVisible();
      await expect(brand).toBeVisible();
      await expect(page.locator(".site-brand-wordmark")).toBeHidden();
      await expect(page.locator(".liquid-nav-anchor")).toBeHidden();
      for (const shortcut of await page.locator(".liquid-action-anchor").all()) {
        await expect(shortcut).toBeHidden();
      }

      const barBox = await page.locator(".mobile-nav-bar").boundingBox();
      const brandBox = await brand.boundingBox();
      const toggleBox = await toggle.boundingBox();
      expect(barBox.x).toBeCloseTo(12, 0);
      expect(barBox.x + barBox.width).toBeCloseTo(width - 12, 0);
      expect(brandBox.height).toBeGreaterThanOrEqual(48);
      expect(
        Math.abs(brandBox.y + brandBox.height / 2 - (barBox.y + barBox.height / 2))
      ).toBeLessThan(2);
      expect(brandBox.x + brandBox.width).toBeLessThan(toggleBox.x);
      expect(toggleBox.x + toggleBox.width).toBeLessThanOrEqual(barBox.x + barBox.width);

      await toggle.click();
      const navigation = page.getByRole("navigation", { name: "Main navigation" });
      await expect(navigation).toBeVisible();
      for (const [label, href] of mainLinks) {
        await expect(navigation.getByRole("link", { name: label, exact: true })).toHaveAttribute(
          "href",
          href
        );
      }
      await navigation.getByRole("button", { name: "Community" }).click();
      for (const [label, href] of communityLinks) {
        await expect(navigation.getByRole("link", { name: label, exact: true })).toHaveAttribute(
          "href",
          href
        );
      }
      await expect(navigation.getByRole("link", { name: "GitHub Organization" })).toHaveAttribute(
        "href",
        "https://github.com/MEDomicsLab"
      );
      const platform = navigation.getByRole("link", { name: "MEDomics Platform" });
      await expect(platform).toHaveAttribute("href", "https://medomics.app/");
      await expect(platform).toHaveClass(/\bblue-paper\b/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

      await page.keyboard.press("Escape");
      await expect(navigation).toBeHidden();
      await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();

      await page.evaluate(() => document.activeElement.blur());
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      for (const element of [brand, page.locator(".mobile-nav-bar")]) {
        await expect.poll(async () => (await element.boundingBox()).y + 64).toBeLessThan(0);
      }
      await page.evaluate(() => window.scrollBy(0, -40));
      await expect.poll(async () => (await brand.boundingBox()).y).toBeCloseTo(brandBox.y, 1);
      await expect
        .poll(async () => (await page.locator(".mobile-nav-bar").boundingBox()).y)
        .toBeCloseTo(barBox.y, 1);
    }
  });

  test("opens the Community menu on hover, preserves it while the pointer crosses the gap, and closes it", async ({
    page,
  }) => {
    await page.goto("/");

    const communityButton = page.getByRole("button", { name: "Community" });
    const menu = page.getByRole("menu");
    await communityButton.hover();
    await expect(communityButton).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();

    for (const [label, href] of communityLinks) {
      await expect(menu.getByRole("menuitem", { name: label })).toHaveAttribute("href", href);
    }

    await menu.hover();
    await page.waitForTimeout(1_100);
    await expect(menu).toBeVisible();

    await page.mouse.move(0, 700);
    await expect(menu).toBeHidden({ timeout: 2_000 });
    await expect(communityButton).toHaveAttribute("aria-expanded", "false");
  });

  test("supports keyboard control and retains the animated contact label", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".neue-home")).toHaveAttribute("data-hero-intro", "complete");

    const communityButton = page.getByRole("button", { name: "Community" });
    const menu = page.getByRole("menu");
    await communityButton.press("ArrowDown");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem").first()).toBeFocused();

    const contactLink = menu.getByRole("menuitem", { name: /(?:Reach|Join) US!/ });
    const initialLabel = await contactLink.textContent();
    await page.waitForTimeout(2_100);
    await expect(contactLink).not.toHaveText(initialLabel ?? "");

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(communityButton).toBeFocused();
  });

  test("Community opens immediately and preserves its trigger and menu close delays", async ({
    page,
  }) => {
    await page.goto("/research");
    await page.evaluate(() => document.fonts.ready);
    await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
    await page.clock.pauseAt(new Date("2026-01-01T00:00:10Z"));

    const trigger = page.getByRole("button", { name: "Community", exact: true });
    const menu = page.getByRole("menu", { name: "Community", exact: true });
    await trigger.hover();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.clock.runFor(60);
    await page.mouse.move(0, 700);
    await page.clock.runFor(999);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.clock.runFor(1);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await trigger.hover();
    await page.clock.runFor(60);
    await menu.hover();
    await page.clock.runFor(1000);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.mouse.move(0, 700);
    await page.clock.runFor(399);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.clock.runFor(1);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  for (const path of ["/", "/research", "/community/news"]) {
    test(`dropdown links use homepage beige for hover and keyboard focus on ${path}`, async ({
      page,
    }) => {
      await page.goto(path);
      const trigger = page.getByRole("button", { name: "Community", exact: true });
      await expect(trigger).toHaveCSS("cursor", "pointer");
      await trigger.hover();
      const menu = page.getByRole("menu", { name: "Community", exact: true });
      const item = menu.getByRole("menuitem").first();
      await item.hover();
      await expect(item).toHaveCSS("color", "rgb(240, 231, 212)");
      await expect(item).toHaveCSS("cursor", "pointer");
      await page.mouse.move(0, 300);
      await trigger.press("ArrowDown");
      await expect(item).toBeFocused();
      await expect(item).toHaveCSS("color", "rgb(240, 231, 212)");
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
    });
  }
});

test.describe("navigation shortcuts", () => {
  test.use({ reducedMotion: "reduce" });

  for (const width of [768, 1200, 1440]) {
    test(`both shortcuts fit and GitHub opens on the first press at ${width}px`, async ({
      page,
      context,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await context.route("https://github.com/**", (route) =>
        route.fulfill({ contentType: "text/html", body: "GitHub organization" })
      );
      await context.route("https://medomics.app/**", (route) =>
        route.fulfill({ contentType: "text/html", body: "MEDomics" })
      );
      for (const path of ["/", "/research"]) {
        await page.goto(path);
        if (path === "/") await page.keyboard.press("Escape");
        await page.evaluate(() => document.fonts.ready);
        await page.mouse.move(0, 600);
        const github = page.locator(".site-shortcuts").getByRole("link", {
          name: path === "/" ? "GitHub Organization" : "GitHub",
          exact: true,
        });
        const platform = page
          .locator(".site-shortcuts")
          .getByRole("link", { name: "MEDomics Platform", exact: true });
        await expect(platform).toHaveAttribute("href", "https://medomics.app/");
        await expect(github).not.toHaveAttribute("aria-haspopup");
        await expect
          .poll(async () => {
            const last = await page.locator(".liquid-ecosystem-anchor").boundingBox();
            return last.x + last.width;
          })
          .toBeLessThanOrEqual(width);
        const nav = await page.locator(".liquid-nav-anchor").boundingBox();
        const first = await page.locator(".liquid-github-anchor").boundingBox();
        const last = await page.locator(".liquid-ecosystem-anchor").boundingBox();
        expect(first.height).toBeGreaterThanOrEqual(44);
        expect(nav.x + nav.width / 2).toBeCloseTo(width / 2, 0);
        if (path === "/") {
          const film = await page.locator(".neue-hero-film").boundingBox();
          expect((first.x + last.x + last.width) / 2).toBeCloseTo(film.x + film.width / 2, 0);
          expect(last.y).toBeCloseTo(first.y, 0);
          expect(first.x + first.width).toBeLessThan(last.x);
          expect(first.y + first.height / 2).toBeCloseTo(film.y + film.height / 2, 0);
          expect(first.x).toBeGreaterThan(film.x);
          expect(last.x + last.width).toBeLessThan(film.x + film.width);
          expect(first.height).toBeGreaterThanOrEqual(64);
        } else {
          expect(first.x + first.width).toBeCloseTo(width - 24, 0);
          expect(last.x + last.width).toBeCloseTo(width - 24, 0);
          expect(last.y - first.y - first.height).toBeCloseTo(8, 0);
        }
        await github.hover();
        await expect(page.getByRole("menu", { name: "MEDomicsLab apps" })).toHaveCount(0);
        const popupPromise = page.waitForEvent("popup");
        await github.click();
        const popup = await popupPromise;
        await expect(popup).toHaveURL("https://github.com/MEDomicsLab");
        await popup.close();
        const platformPopup = page.waitForEvent("popup");
        await platform.click();
        await expect(await platformPopup).toHaveURL("https://medomics.app/");
      }
    });
  }
});

test.describe("phone menu shortcuts", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("the menu opens the GitHub organisation and the MEDomics Platform", async ({
    page,
    context,
  }) => {
    await context.route("https://github.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "GitHub organization" })
    );
    await context.route("https://medomics.app/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "MEDomics" })
    );
    await page.goto("/research");
    const toggle = page.locator(".mobile-nav-burger");
    const menu = page.getByRole("navigation", { name: "Main navigation" });
    await toggle.tap();
    const popupPromise = page.waitForEvent("popup");
    await menu.getByRole("link", { name: "GitHub Organization", exact: true }).tap();
    const popup = await popupPromise;
    await expect(popup).toHaveURL("https://github.com/MEDomicsLab");
    await popup.close();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.tap();
    const platformPopup = page.waitForEvent("popup");
    await menu.getByRole("link", { name: "MEDomics Platform", exact: true }).tap();
    await expect(await platformPopup).toHaveURL("https://medomics.app/");
    await expect(page).toHaveURL(/\/research$/);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});

for (const width of [768, 1440]) {
  test(`shortcuts wait five seconds before fading at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/research");
    await page.evaluate(() => document.fonts.ready);
    await page.clock.install({ time: new Date("2026-10-02T12:00:00Z") });
    await page.clock.pauseAt(new Date("2026-10-02T12:00:01Z"));
    await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
    const shortcuts = page.locator(".liquid-action-anchor");
    await page.clock.fastForward(4999);
    for (const shortcut of await shortcuts.all()) await expect(shortcut).not.toHaveClass(/is-idle/);
    await page.clock.fastForward(1);
    for (const shortcut of await shortcuts.all())
      await expect(shortcut).toHaveCSS("--glass-opacity", "0.4");
    await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
    for (const shortcut of await shortcuts.all())
      await expect(shortcut).toHaveCSS("--glass-opacity", "1");
  });
}

test("both shortcuts use the same icon, label and arrow hover animation", async ({ page }) => {
  await page.goto("/research");
  for (const label of ["GitHub", "MEDomics Platform"]) {
    const shortcut = page.getByRole("link", { name: label, exact: true });
    await shortcut.hover();
    await expect(shortcut.locator(".nav-action-slide__icon")).toHaveCSS("opacity", "0");
    await expect(shortcut.locator(".nav-action-slide__arrow")).toHaveCSS("opacity", "1");
    await expect(shortcut.locator(".nav-action-slide__text")).not.toHaveCSS("transform", "none");
    await page.mouse.move(0, 600);
    await expect(shortcut.locator(".nav-action-slide__icon")).toHaveCSS("opacity", "1");
    await expect(shortcut.locator(".nav-action-slide__arrow")).toHaveCSS("opacity", "0");
  }
});

for (const width of [1100, 1440]) {
  test(`hero shortcuts stay visible, dock on scroll and return to the film at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.keyboard.press("Escape");
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 600);
    await page.clock.install({ time: new Date("2026-10-02T12:00:00Z") });
    await page.clock.pauseAt(new Date("2026-10-02T12:00:01Z"));
    const shortcuts = page.locator(".liquid-action-anchor");
    const github = page.locator(".liquid-github-anchor a");
    await page.clock.fastForward(8000);
    for (const shortcut of await shortcuts.all()) {
      await expect(shortcut).not.toHaveClass(/is-idle/);
      await expect(shortcut).toHaveCSS("--glass-opacity", "1");
    }
    const initial = await page.locator(".liquid-github-anchor").boundingBox();
    await page.evaluate(() => window.scrollTo(0, 160));
    await page.clock.runFor(100);
    const midway = await page.locator(".liquid-github-anchor").boundingBox();
    const mobile = width <= 767;
    expect(midway.x).toBeGreaterThan(initial.x);
    if (mobile) expect(midway.y).toBeGreaterThan(initial.y);
    else expect(midway.y).toBeLessThan(initial.y);
    await page.evaluate(() =>
      window.scrollTo(0, document.querySelector(".neue-hero").offsetHeight * 0.38 - 1)
    );
    await expect
      .poll(async () => {
        await page.clock.runFor(100);
        return page
          .locator(".site-shortcuts")
          .evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--shortcut-growth")));
      })
      .toBeLessThan(0.001);
    const arriving = await page.locator(".liquid-github-anchor").boundingBox();
    expect(arriving.height).toBeLessThan(initial.height);
    await page.evaluate(() =>
      window.scrollTo(0, Math.ceil(document.querySelector(".neue-hero").offsetHeight * 0.38) + 2)
    );
    await expect
      .poll(async () => {
        await page.clock.runFor(100);
        return github.getAttribute("aria-label");
      })
      .toBe("GitHub");
    await expect(page.getByRole("link", { name: "GitHub", exact: true })).toBeVisible();
    const first = await page.locator(".liquid-github-anchor").boundingBox();
    const last = await page.locator(".liquid-ecosystem-anchor").boundingBox();
    expect(first.y).toBeCloseTo(arriving.y, 0);
    if (mobile) {
      expect(first.x + first.width / 2).toBeCloseTo(width / 2, 0);
      expect(last.x + last.width / 2).toBeCloseTo(width / 2, 0);
      expect(last.y + last.height).toBeCloseTo(900 - 16, 0);
    } else {
      expect(first.x + first.width).toBeCloseTo(width - 24, 0);
      expect(last.x + last.width).toBeCloseTo(first.x + first.width, 0);
    }
    expect(last.y - first.y - first.height).toBeCloseTo(8, 0);
    await page.clock.fastForward(5100);
    for (const shortcut of await shortcuts.all()) await expect(shortcut).toHaveClass(/is-idle/);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect
      .poll(async () => {
        await page.clock.runFor(100);
        return github.getAttribute("aria-label");
      })
      .toBe("GitHub Organization");
    await expect(
      page
        .locator(".site-shortcuts")
        .getByRole("link", { name: "GitHub Organization", exact: true })
    ).toBeVisible();
    const returned = await page.locator(".liquid-github-anchor").boundingBox();
    expect(returned.x).toBeCloseTo(initial.x, 0);
    expect(returned.y).toBeCloseTo(initial.y, 0);
    for (const shortcut of await shortcuts.all()) await expect(shortcut).not.toHaveClass(/is-idle/);
  });
}
