import { expect, type Page } from "@playwright/test";

/** Signs up a fresh user (local Supabase has email confirmation off) and creates a business. */
export async function signUpWithBusiness(page: Page, businessName = "Galletas E2E") {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Tu nombre").fill("Prueba E2E");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill("Secreta123!");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByLabel("Nombre del negocio").fill(businessName);
  await page.getByRole("button", { name: "Crear negocio" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  return { email };
}

export async function createIngredient(page: Page, name: string, unit: string) {
  await page.goto("/ingredients/new");
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Unidad de inventario").selectOption(unit);
  await page.getByRole("button", { name: "Crear ingrediente" }).click();
  await expect(page).toHaveURL(/\/ingredients\/[0-9a-f-]{36}$/);
  return page.url();
}

export async function createSupplierWithPresentation(page: Page, supplier: string, ingredient: string, presentation: string, qty: string, unit: string, price: string) {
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
