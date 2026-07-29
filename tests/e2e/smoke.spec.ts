import { test, expect } from "@playwright/test";

test("marketing landing renders Blendr brand", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /blendr/i }).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("explore page loads", async ({ page }) => {
  await page.goto("/explore");
  await expect(page.getByRole("heading", { name: "Explore" })).toBeVisible();
});
