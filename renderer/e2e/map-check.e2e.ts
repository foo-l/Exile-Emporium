import { test, expect, type Page } from "./fake-host";
import { WAYSTONE } from "./items";

const mark = (page: Page, modifier: string) =>
  page.getByRole("button", { name: modifier }).locator("i");

const DAMAGE = "28% increased Monster Damage";
const PROJECTILES = "Monsters fire 2 additional Projectiles";

test("a map modifier mark cycles through all marks, and profile III keeps its own", async ({
  page,
  host,
}) => {
  host.copyItem(WAYSTONE, { target: "item-check" });
  const damage = page.getByRole("button", { name: DAMAGE });
  await expect(damage).toBeVisible();
  await expect(mark(page, DAMAGE)).not.toHaveClass(/fa-/);

  // danger, warning, good, seen, and from seen to danger again
  for (const icon of [
    "fa-skull-crossbones",
    "fa-exclamation-triangle",
    "fa-check",
    undefined,
    "fa-skull-crossbones",
  ]) {
    await damage.click();
    if (icon) await expect(mark(page, DAMAGE)).toHaveClass(new RegExp(icon));
    else await expect(mark(page, DAMAGE)).not.toHaveClass(/fa-/);
  }
  // back to seen for the saved check below
  await damage.click();
  await damage.click();
  await damage.click();
  await expect(mark(page, DAMAGE)).not.toHaveClass(/fa-/);

  // profile III starts without marks of its own
  await page.getByRole("button", { name: "III", exact: true }).click();
  await expect(mark(page, DAMAGE)).not.toHaveClass(/fa-/);
  await expect(mark(page, "-10% maximum Player Resistances")).not.toHaveClass(
    /fa-/,
  );
  await page.getByRole("button", { name: PROJECTILES }).click();
  await expect(mark(page, PROJECTILES)).toHaveClass(/fa-skull-crossbones/);

  // profile I has kept its own
  await page.getByRole("button", { name: "I", exact: true }).click();
  await expect(mark(page, PROJECTILES)).not.toHaveClass(/fa-/);
  await expect(mark(page, "-10% maximum Player Resistances")).toHaveClass(
    /fa-exclamation-triangle/,
  );

  await page.getByRole("button", { name: "hide" }).click();
  await expect(damage).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect
    .poll(() => {
      const saved = host.received.findLast(
        (event) => event.name === "CLIENT->MAIN::save-config",
      );
      if (saved?.name !== "CLIENT->MAIN::save-config") return undefined;
      const config = JSON.parse(saved.payload.contents);
      return config.widgets.find(
        (widget: { wmType: string }) => widget.wmType === "item-check",
      ).maps;
    })
    .toMatchObject({
      profile: 1,
      selectedStats: [
        { matcher: "#% maximum Player Resistances", decision: "w--" },
        { matcher: "#% increased Monster Damage", decision: "s--" },
        { matcher: "Monsters fire # additional Projectiles", decision: "--d" },
      ],
    });
});

test("a waystone with a modifier the app does not know lists it as not recognized", async ({
  page,
  host,
}) => {
  host.copyItem(
    WAYSTONE.replace(
      "--------\nCan be used",
      '{ Suffix Modifier "of Nonsense" (Tier: 1) }\nMonsters are made of invented nonsense\n--------\nCan be used',
    ),
    { target: "item-check" },
  );

  await expect(page.getByRole("button", { name: DAMAGE })).toBeVisible();
  await expect(
    page.getByText("Not recognized modifier", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText("Monsters are made of invented nonsense"),
  ).toBeVisible();
});
