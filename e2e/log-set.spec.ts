import { expect, test } from "@playwright/test";

test("logging a set shows it under its exercise", async ({ page }) => {
  await page.goto("/");

  // Each test starts in a fresh browser, so nothing is saved yet.
  await page.getByRole("button", { name: "Start workout" }).click();
  await expect(page.getByText("No sets logged yet.")).toBeVisible();

  await page.getByLabel("Exercise").fill("Squat");
  await page.getByLabel("kg").fill("180");
  await page.getByLabel("Reps").fill("4");
  await page.getByLabel("RPE").fill("7");
  await page.getByRole("button", { name: "Log set" }).click();

  await expect(page.getByText("Squat", { exact: true })).toBeVisible();
  await expect(page.getByText("Set 1: 180 kg × 4 @ RPE 7")).toBeVisible();
  await expect(page.getByText("No sets logged yet.")).toBeHidden();
});
