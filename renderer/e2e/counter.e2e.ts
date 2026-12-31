import { test, expect, type Page } from "./fake-host";

const openMore = async (page: Page) => {
  await page.locator("button:has(i.fa-ellipsis-h)").hover();
  await expect(page.getByText("add widget…")).toBeVisible();
};
const counterEntry = (page: Page) =>
  page.getByRole("button", { name: "Counter", exact: true });
const settings = (page: Page) =>
  page.getByRole("button", { name: "Settings - Exile Emporium" });
const save = (page: Page) =>
  page.getByRole("button", { name: "Save", exact: true });

async function setCounterAlpha(page: Page, on: boolean) {
  await settings(page).click();
  await page.getByRole("button", { name: "General", exact: true }).click();
  const alphas = page.getByRole("checkbox", {
    name: "Enable experimental features",
  });
  if (on) await alphas.check();
  await page
    .getByRole("checkbox", { name: "Counter widget (counting by hand only)" })
    .setChecked(on);
  await save(page).click();
}

test("the counter widget is not offered by default", async ({ page }) => {
  await openMore(page);
  await expect(
    page.getByRole("button", { name: "Notepad", exact: true }),
  ).toBeVisible();
  await expect(counterEntry(page)).toBeHidden();
});

test("with its experimental option on, a counter counts by hand; with it off, the counter is not shown", async ({
  page,
}) => {
  await setCounterAlpha(page, true);
  await openMore(page);
  await counterEntry(page).click();
  await page.mouse.move(0, 0);

  const widget = page.locator('[id^="widget-"]').last();
  await widget.locator(":scope > div").first().hover();
  await widget.getByRole("button", { name: "edit", exact: true }).click();
  await page.getByRole("button", { name: "Add command" }).click();
  await save(page).click();

  const value = widget.getByRole("spinbutton");
  const plus = widget.locator("button:has(i.fa-plus)");
  await expect(value).toHaveValue("0");
  await plus.click();
  await plus.click();
  await expect(value).toHaveValue("2");
  await widget.locator("button:has(i.fa-minus)").click();
  await expect(value).toHaveValue("1");

  await setCounterAlpha(page, false);
  await expect(value).toBeHidden();
  await openMore(page);
  await expect(counterEntry(page)).toBeHidden();
});
