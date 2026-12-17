import { expect, test, type Page } from "@playwright/test";
import { signUpWithBusiness } from "./helpers";

async function createIngredient(page: Page, name: string, unit: string) {
  await page.goto("/ingredients/new");
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Unidad de inventario").selectOption(unit);
  await page.getByRole("button", { name: "Crear ingrediente" }).click();
  await expect(page).toHaveURL(/\/ingredients\/[0-9a-f-]{36}$/);
  return page.url();
}

async function createSupplierWithPresentation(page: Page, supplier: string, ingredient: string, presentation: string, qty: string, unit: string, price: string) {
  await page.goto("/suppliers/new");
  await page.getByLabel("Nombre comercial").fill(supplier);
  await page.getByRole("button", { name: "Crear proveedor" }).click();
  await expect(page).toHaveURL(/\/suppliers\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "Agregar presentación" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Ingrediente").selectOption({ label: ingredient });
  await dlg.getByLabel("Presentación").fill(presentation);
  await dlg.getByLabel("Contenido").fill(qty);
  await dlg.getByLabel("Unidad").selectOption(unit);
  await dlg.getByLabel("Precio (opcional)").fill(price);
  await dlg.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByText("Presentación agregada.")).toBeVisible();
}

test("compare suppliers and keep price history", async ({ page }) => {
  await signUpWithBusiness(page);
  const ingredientUrl = await createIngredient(page, "Chocolate amargo", "g");
  await createSupplierWithPresentation(page, "Proveedor A", "Chocolate amargo", "Bolsa 1 kg", "1", "kg", "185");
  await createSupplierWithPresentation(page, "Proveedor B", "Chocolate amargo", "Bolsa 2 kg", "2", "kg", "340");

  // price normalized per gram: 340 / 2000 = 0.17
  await expect(page.getByText("$0.17/g")).toBeVisible();
  await page.getByRole("button", { name: "Nuevo precio" }).click();
  await page.getByRole("dialog").getByLabel("Precio por paquete").fill("360");
  await page.getByRole("dialog").getByRole("button", { name: "Guardar precio" }).click();
  await expect(page.getByText("Precio registrado.")).toBeVisible();
  await expect(page.getByText("▲ 5.9%")).toBeVisible();
  await page.getByText("Historial (2)").click();
  await expect(page.getByText("$340.00").first()).toBeVisible();

  await page.goto(ingredientUrl);
  // A: 0.185/g, B: 0.18/g -> B cheapest
  await expect(page.getByText("Más barato")).toBeVisible();
  const first = page.locator("li").filter({ hasText: "Más barato" });
  await expect(first).toContainText("Proveedor B");
});

test("rejects incompatible units", async ({ page }) => {
  await signUpWithBusiness(page);
  await createIngredient(page, "Leche", "ml");
  await page.goto("/suppliers/new");
  await page.getByLabel("Nombre comercial").fill("Lechería");
  await page.getByRole("button", { name: "Crear proveedor" }).click();
  await page.getByRole("button", { name: "Agregar presentación" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Ingrediente").selectOption({ label: "Leche" });
  // UI only offers volume units for a ml ingredient
  await expect(dlg.getByLabel("Unidad").locator("option")).toHaveText(["ml", "L"]);
});
