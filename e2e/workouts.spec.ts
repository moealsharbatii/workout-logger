import { expect, Page, test } from "@playwright/test";

const HOUR = 60 * 60 * 1000;
const MONDAY_6PM = new Date("2026-12-07T18:00:00");

async function logSquat(page: Page, kg: string) {
  // Exact text box names: "kg" alone would also match a Delete button's label, "... 180 kg ...".
  const box = (name: string) => page.getByRole("textbox", { name, exact: true });
  await box("Exercise").fill("Squat");
  await box("kg").fill(kg);
  await box("Reps").fill("4");
  await box("RPE").fill("7");
  await page.getByRole("button", { name: "Log set" }).click();
}

// What the app has saved. Until History exists (PR 3) this is the only way
// to see a Finished Workout, so a few tests peek at storage on purpose.
async function savedWorkouts(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("workouts") ?? "[]"));
}

test("with no Workout running, only Start workout is offered", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("No workout running.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start workout" })).toBeVisible();
  await expect(page.getByLabel("Exercise")).toBeHidden();
  await expect(page.getByRole("button", { name: "Log set" })).toBeHidden();
});

test("starting, logging and finishing a Workout", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start workout" }).click();
  await logSquat(page, "180");
  await expect(page.getByText("Set 1: 180 kg × 4 @ RPE 7")).toBeVisible();

  await page.getByRole("button", { name: "Finish workout" }).click();

  // Back to the start, with an empty form for the next Workout.
  await expect(page.getByRole("button", { name: "Start workout" })).toBeVisible();
  await expect(page.getByText("Set 1: 180 kg × 4 @ RPE 7")).toBeHidden();

  const workouts = await savedWorkouts(page);
  expect(workouts).toHaveLength(1);
  expect(workouts[0].finishedAt).not.toBeNull();
  expect(workouts[0].sets).toHaveLength(1);

  // A new Workout starts empty: last Workout's Sets don't carry over.
  await page.getByRole("button", { name: "Start workout" }).click();
  await expect(page.getByText("No sets logged yet.")).toBeVisible();
});

test("finishing a Workout with no Sets throws it away", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start workout" }).click();
  await page.getByRole("button", { name: "Finish workout" }).click();

  await expect(page.getByRole("button", { name: "Start workout" })).toBeVisible();
  expect(await savedWorkouts(page)).toEqual([]);
});

test("reloading mid-Workout brings back the same Workout", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start workout" }).click();
  await logSquat(page, "180");
  await logSquat(page, "185");

  await page.reload();

  await expect(page.getByText("Set 1: 180 kg × 4 @ RPE 7")).toBeVisible();
  await expect(page.getByText("Set 2: 185 kg × 4 @ RPE 7")).toBeVisible();
  await expect(page.getByRole("button", { name: "Finish workout" })).toBeVisible();
});

test.describe("a Workout left open", () => {
  // Control the browser's clock so "4 hours later" happens instantly.
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: MONDAY_6PM });
    await page.goto("/");
    await page.getByRole("button", { name: "Start workout" }).click();
    await logSquat(page, "180");
  });

  test("is not questioned just under 4 hours after the last Set", async ({ page }) => {
    await page.clock.setSystemTime(MONDAY_6PM.getTime() + 4 * HOUR - 60_000);
    await page.reload();

    await expect(page.getByText("Set 1: 180 kg × 4 @ RPE 7")).toBeVisible();
    await expect(page.getByText(/Finish it\?/)).toBeHidden();
  });

  test("asks to finish 4 hours after the last Set; Finish records the last Set's time", async ({ page }) => {
    const lastSetAt = (await savedWorkouts(page))[0].sets[0].loggedAt;

    await page.clock.setSystemTime(MONDAY_6PM.getTime() + 72 * HOUR); // Thursday
    await page.reload();

    await expect(page.getByText(/You still have a workout open from .*\. Finish it\?/)).toBeVisible();
    await expect(page.getByLabel("Exercise")).toBeHidden();

    await page.getByRole("button", { name: "Finish", exact: true }).click();

    await expect(page.getByRole("button", { name: "Start workout" })).toBeVisible();
    const workouts = await savedWorkouts(page);
    expect(workouts[0].finishedAt).toBe(lastSetAt); // not Thursday
  });

  test("Keep going returns to the Workout with its Sets", async ({ page }) => {
    await page.clock.setSystemTime(MONDAY_6PM.getTime() + 5 * HOUR);
    await page.reload();

    await page.getByRole("button", { name: "Keep going" }).click();

    await expect(page.getByText("Set 1: 180 kg × 4 @ RPE 7")).toBeVisible();
    await expect(page.getByText(/Finish it\?/)).toBeHidden();
    expect((await savedWorkouts(page))[0].finishedAt).toBeNull();
  });
});

test("a stale Workout with no Sets is thrown away when finished", async ({ page }) => {
  await page.clock.install({ time: MONDAY_6PM });
  await page.goto("/");
  await page.getByRole("button", { name: "Start workout" }).click();

  await page.clock.setSystemTime(MONDAY_6PM.getTime() + 5 * HOUR);
  await page.reload();
  await page.getByRole("button", { name: "Finish", exact: true }).click();

  await expect(page.getByRole("button", { name: "Start workout" })).toBeVisible();
  expect(await savedWorkouts(page)).toEqual([]);
});

test("sets saved the old way are deleted on first launch", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem("sets", JSON.stringify([{ id: "1", exercise: "Bench", date: "2026-11-25" }]))
  );

  await page.reload();

  await expect(page.getByText("No workout running.")).toBeVisible();
  await expect(page.getByText("Bench")).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("sets"))).toBeNull();
});
