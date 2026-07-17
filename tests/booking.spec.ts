import { expect, test, type Page } from "@playwright/test";

async function describeNeed(page: Page, symptom: string) {
  await page.getByTestId("chat-input").fill(symptom);
  await page.getByTestId("chat-send").click();
}

async function completeValidation(page: Page, name: string, reason: string) {
  await page.getByTestId("patient-name").fill(name);
  await page.getByTestId("booking-reason").fill(reason);
  await page.getByTestId("confirm-booking").click();
}

test("AC1: typing a symptom yields a specialty-matched doctor list with open slots (FR2, FR3)", async ({ page }) => {
  await page.goto("/");
  await describeNeed(page, "I've had a rash on my arm for a week");
  await expect(page.getByTestId("matched-specialty")).toContainText("Dermatology");
  const list = page.getByTestId("doctor-list");
  await expect(list).toBeVisible();
  await expect(list).toContainText("Dr. Marcus Lee");
  await expect(list).toContainText("Dr. Priya Nair");
  await expect(page.getByTestId("slot-lee-thu-1400")).toBeEnabled();
  await expect(page.getByTestId("slot-nair-wed-0900")).toBeEnabled();
});

test("AC2: selecting a slot and confirming produces a booking summary and removes the slot from availability (FR4, FR5, FR6)", async ({ page }) => {
  await page.goto("/");
  await describeNeed(page, "I've had a rash on my arm for a week");
  await page.getByTestId("slot-lee-thu-1400").click();
  await completeValidation(page, "Alex Rivera", "Persistent rash on my left arm");
  const summary = page.getByTestId("booking-summary");
  await expect(summary).toBeVisible();
  await expect(summary).toContainText("Dr. Marcus Lee");
  await expect(summary).toContainText("Thu");
  await expect(summary).toContainText("2:00 PM");
  await expect(summary).toContainText("Alex Rivera");
  const bookedSlot = page.getByTestId("slot-lee-thu-1400");
  await expect(bookedSlot).toBeDisabled();
  await expect(bookedSlot).toContainText("Booked");
});

test("AC3: the reasoning trail advances visibly through intake, match, validate, book (FR7)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("trail-intake")).toHaveAttribute("data-active", "true");
  await describeNeed(page, "My knee hurts after a sprain on a trail run");
  await expect(page.getByTestId("trail-match")).toHaveAttribute("data-active", "true");
  await expect(page.getByTestId("trail-intake")).toHaveAttribute("data-active", "false");
  await page.getByTestId("slot-petrov-tue-1000").click();
  await expect(page.getByTestId("trail-validate")).toHaveAttribute("data-active", "true");
  await completeValidation(page, "Jordan Blake", "Knee pain after a sprain");
  await expect(page.getByTestId("trail-book")).toHaveAttribute("data-active", "true");
  await expect(page.getByTestId("trail-validate")).toHaveAttribute("data-active", "false");
});

test("AC4 (FR8): with no AI key the full booking flow completes via keyword fallback, with no console errors and no blank screen", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto("/");
  await expect(page.getByTestId("byok-hint")).toBeVisible();
  await describeNeed(page, "chest pain when I climb stairs");
  await expect(page.getByTestId("matched-specialty")).toContainText("Cardiology");
  await expect(page.getByTestId("agent-source").last()).toHaveText("Keyword fallback");
  await page.getByTestId("slot-okafor-mon-1100").click();
  await completeValidation(page, "Sam Chen", "Chest pain when climbing stairs");
  const summary = page.getByTestId("booking-summary");
  await expect(summary).toBeVisible();
  await expect(summary).toContainText("Dr. Amara Okafor");
  expect(errors).toEqual([]);
  expect((await page.locator("body").innerText()).trim().length).toBeGreaterThan(100);
});

test("FR5 edge: confirming without name or reason shows a validation error and does not book", async ({ page }) => {
  await page.goto("/");
  await describeNeed(page, "Sudden acne breakout on my face");
  await page.getByTestId("slot-nair-wed-0900").click();
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("validation-error")).toContainText("name");
  await expect(page.getByTestId("booking-summary")).toHaveCount(0);
  await page.getByTestId("patient-name").fill("Riley Fox");
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("validation-error")).toBeVisible();
  await expect(page.getByTestId("booking-summary")).toHaveCount(0);
});
