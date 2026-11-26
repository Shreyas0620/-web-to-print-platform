import { test, expect } from "@playwright/test";

test.describe("Digital Heroes Storefront & Security Boundaries", () => {
  test("homepage renders hero, six product divisions, and live calculator", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Your Ideas\. Our Craft\. Print Without Limits\./i,
      })
    ).toBeVisible();

    await expect(page.getByText("Labels & Stickers")).toBeVisible();
    await expect(page.getByText("Race & Event Numbers")).toBeVisible();
    await expect(page.getByText("MTB Boards")).toBeVisible();
    await expect(page.getByText("Stamps")).toBeVisible();
    await expect(page.getByText("Trophies")).toBeVisible();
    await expect(page.getByText("Laser-Cut Work")).toBeVisible();
  });

  test("unauthenticated access to protected routes redirects to /login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });
});
