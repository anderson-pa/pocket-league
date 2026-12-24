import { type Page, expect, test } from "@playwright/test";

async function signIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Passcode").fill("test-passcode");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Leagues" })).toBeVisible();
}

async function addPlayers(page: Page, names: string[]) {
  await page.goto("/players");
  for (const name of names) {
    await page.getByLabel("Name").fill(name);
    await page.getByRole("button", { name: "Add player" }).click();
    await expect(page.getByRole("link", { name })).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveValue("");
  }
}

async function startLeague(page: Page, name: string, members: string[], setup?: () => Promise<void>) {
  await page.goto("/leagues/new");
  await page.getByLabel("Name").fill(name);
  await setup?.();
  for (const member of members) await page.getByLabel(member).check();
  await page.getByRole("button", { name: "Start league" }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}

const standing = (page: Page, name: string) => page.locator(".standings tbody tr").filter({ hasText: name });

test("a scorekeeper runs a league and friends follow it", async ({ page, browser }) => {
  await signIn(page);
  await addPlayers(page, ["Ana", "Ben", "Cleo"]);

  await page.getByLabel("Name").fill("ana");
  await page.getByRole("button", { name: "Add player" }).click();
  await expect(page.getByText("There's already a player called ana.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("ana");

  await startLeague(page, "Friday 8-ball", ["Ana", "Ben", "Cleo"], async () => {
    await page.getByLabel("Game").selectOption("8-ball");
  });
  await expect(page.getByRole("heading", { name: "Still to play (3)" })).toBeVisible();

  const friendContext = await browser.newContext();
  const friend = await friendContext.newPage();
  await friend.goto((await page.getByRole("link", { name: "See what friends see" }).getAttribute("href"))!);
  await expect(friend.getByRole("heading", { name: "Friday 8-ball" })).toBeVisible();
  await expect(friend.locator("main button")).toHaveCount(0);
  expect(await friend.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  // Record a winner from the grid.
  await page.getByRole("button", { name: "Ana against Ben: not played" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ben" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(standing(page, "Ben")).toHaveText(/^1Ben101$/);
  await expect(page.getByRole("heading", { name: "Still to play (2)" })).toBeVisible();

  // The friend's page catches up without being reloaded.
  await expect(standing(friend, "Ben")).toHaveText(/^1Ben101$/, { timeout: 15_000 });

  // With no signal, the friend still sees the last standings.
  await friendContext.setOffline(true);
  await friend.waitForTimeout(11_000);
  await expect(standing(friend, "Ben")).toHaveText(/^1Ben101$/);
  await friendContext.setOffline(false);

  // Correct it, then clear it.
  await page.getByRole("button", { name: "Ben against Ana: won" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ana" }).click();
  await expect(standing(page, "Ana")).toHaveText(/^1Ana101$/);
  await page.getByRole("button", { name: "Ana against Ben: won" }).click();
  await page.getByRole("button", { name: "Clear result" }).click();
  await expect(page.getByRole("heading", { name: "Still to play (3)" })).toBeVisible();

  // Finishing the league locks its results.
  await page.getByRole("link", { name: "League settings" }).click();
  await page.getByLabel(/Finished/).check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.getByRole("link", { name: "Back to Friday 8-ball" }).click();
  await expect(page.getByText("8-ball, finished")).toBeVisible();
  await expect(page.locator(".grid button")).toHaveCount(0);

  // Replacing the link cuts off the old one.
  await page.getByRole("link", { name: "League settings" }).click();
  await page.getByRole("button", { name: "Replace link" }).click();
  await expect(friend.getByRole("heading", { name: "Nothing here" })).toBeVisible({ timeout: 15_000 });
  await friend.reload();
  await expect(friend.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await friendContext.close();
});

test("teams play in a league for their size, and latecomers can join", async ({ page }) => {
  await signIn(page);
  await addPlayers(page, ["Dev", "Eli", "Fay", "Gus", "Hal", "Ivy"]);

  await page.goto("/teams");
  for (const [team, one, two] of [["Aces", "Dev", "Eli"], ["Kings", "Fay", "Gus"], ["Jacks", "Hal", "Ivy"]]) {
    await page.getByLabel("Name").fill(team);
    await page.getByLabel(one).check();
    await page.getByRole("button", { name: "Add team" }).click();
    await expect(page.getByText("Pick at least two players.")).toBeVisible();
    await page.getByLabel(two).check();
    await page.getByRole("button", { name: "Add team" }).click();
    await expect(page.getByRole("link", { name: `${team} ${one}, ${two}` })).toBeVisible();
    await expect(page.getByLabel(one)).not.toBeChecked();
  }

  await startLeague(page, "Spades night", ["Aces", "Kings"], async () => {
    // Spades is only played two a side, so single players aren't offered.
    await page.getByLabel("Game").selectOption("Spades");
    await expect(page.getByLabel("Sides").locator("option")).toHaveText(["Teams of 2"]);
    await expect(page.getByRole("checkbox", { name: "Dev", exact: true })).toHaveCount(0);
  });

  await page.getByRole("button", { name: "Aces v Kings" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Kings" }).click();
  await expect(page.getByText("Every match has been played.")).toBeVisible();

  await page.getByRole("link", { name: "League settings" }).click();
  await page.getByLabel("Add a latecomer").selectOption("Jacks");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("button", { name: "Remove" })).toHaveCount(1);
  await page.getByRole("link", { name: "Back to Spades night" }).click();
  await expect(page.getByRole("heading", { name: "Still to play (2)" })).toBeVisible();
  await expect(standing(page, "Kings")).toContainText("1");
});

test("nothing is reachable without the passcode", async ({ page, request }) => {
  for (const path of ["/", "/players", "/teams", "/leagues/new"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
    expect(await (await request.get(path)).text()).not.toContain("Friday 8-ball");
  }
  await page.goto("/view/not-a-real-link");
  await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  expect((await request.get("/view/not-a-real-link/stamp")).status()).toBe(404);

  await page.context().addCookies([
    { name: "scorekeeper", value: "9999999999999.forged", url: page.url() },
  ]);
  await page.goto("/players");
  await expect(page).toHaveURL(/\/login$/);

  for (let i = 0; i < 10; i++) {
    await page.getByLabel("Passcode").fill(`wrong-${i}`);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("That passcode isn't right.")).toBeVisible();
  }
  await page.getByLabel("Passcode").fill("test-passcode");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(/Too many wrong tries/)).toBeVisible();
});
