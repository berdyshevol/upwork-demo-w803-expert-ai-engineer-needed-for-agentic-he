import { expect, test } from "@playwright/test";

test("BYOK gate: without a key the AI hint is visible and classification runs in fallback mode", async ({ page }) => {
  await page.goto("/");
  const hint = page.getByTestId("byok-hint");
  await expect(hint).toBeVisible();
  await expect(hint).toContainText(
    "Choose a provider and paste your API key in Settings to enable live AI."
  );
  await expect(page.getByTestId("byok-status")).toHaveCount(0);
  await page.getByTestId("chat-input").fill("Migraines most mornings this month");
  await page.getByTestId("chat-send").click();
  await expect(page.getByTestId("agent-source").last()).toHaveText("Keyword fallback");
  await expect(page.getByTestId("matched-specialty")).toContainText("Neurology");
});

test("BYOK happy path: with a saved (mock) key the agent answers via the AI path with deterministic output", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "byok",
      JSON.stringify({ provider: "mock", apiKey: "test", model: "mock" })
    );
  });
  await page.goto("/");
  await expect(page.getByTestId("byok-status")).toBeVisible();
  await expect(page.getByTestId("byok-status")).toContainText("mock");
  await expect(page.getByTestId("byok-hint")).toHaveCount(0);
  await page.getByTestId("chat-input").fill("I've had a rash on my arm for a week");
  await page.getByTestId("chat-send").click();
  await expect(page.getByTestId("agent-source").last()).toHaveText("AI classified");
  await expect(page.getByTestId("matched-specialty")).toContainText("Dermatology");
  await expect(page.getByTestId("doctor-list")).toContainText("Dr. Marcus Lee");
});

test("Settings: provider dropdown syncs key label and model options; Save persists localStorage.byok; Clear wipes it", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByTestId("api-key-label")).toHaveText("Anthropic API key");
  await expect(page.getByTestId("model-select")).toHaveValue("claude-haiku-4-5");
  await page.getByTestId("provider-select").selectOption("openai");
  await expect(page.getByTestId("api-key-label")).toHaveText("OpenAI API key");
  await expect(page.getByTestId("model-select")).toHaveValue("gpt-4o-mini");
  await expect(page.getByTestId("model-select").locator("option")).toHaveCount(3);
  await page.getByTestId("provider-select").selectOption("google");
  await expect(page.getByTestId("api-key-label")).toHaveText("Google API key");
  await expect(page.getByTestId("model-select")).toHaveValue("gemini-2.0-flash");
  await page.getByTestId("provider-select").selectOption("openai");
  await page.getByTestId("api-key-input").fill("sk-test-123");
  await page.getByTestId("save-byok").click();
  await expect(page.getByTestId("byok-status-msg")).toContainText("saved", { ignoreCase: true });
  const stored = await page.evaluate(() => localStorage.getItem("byok"));
  expect(JSON.parse(stored as string)).toEqual({
    provider: "openai",
    apiKey: "sk-test-123",
    model: "gpt-4o-mini",
  });
  await page.getByTestId("clear-byok").click();
  expect(await page.evaluate(() => localStorage.getItem("byok"))).toBeNull();
});
