import { expect, type Page } from "@playwright/test";
import { TEST_PASSWORD, createTestUser } from "../support/admin-users";

/** Creates a confirmed user (public sign-up is disabled), signs in and creates a business. */
export async function signUpWithBusiness(page: Page, businessName = "Galletas E2E") {
  const email = await createTestUser();
  await page.goto("/login");
  await page.waitForLoadState("networkidle"); // let the form hydrate before typing
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(TEST_PASSWORD);
  await expect(page.getByLabel("Correo")).toHaveValue(email);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 15_000 });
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

/**
 * A bakery ready to sell: Harina ($30/kg, 3 kg in stock), product "Galleta"
 * with variant "Caja de 6" ($120), an active recipe (12 cookies = 600 g harina)
 * and a customer "Cafetería Luna".
 */
export async function setupBakery(page: Page) {
  await signUpWithBusiness(page);
  await createIngredient(page, "Harina", "g");
  await createSupplierWithPresentation(page, "Molino", "Harina", "Bulto 1 kg", "1", "kg", "30");

  await page.goto("/products/new");
  await page.getByLabel("Nombre del producto").fill("Galleta");
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
  const productUrl = page.url();
  await page.getByRole("button", { name: "Agregar presentación" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Nombre").fill("Caja de 6");
  await dlg.getByLabel(/Piezas/).fill("6");
  await dlg.getByLabel("Precio de venta").fill("120");
  await dlg.getByRole("button", { name: "Crear presentación" }).click();
  await expect(dlg).toBeHidden();

  await page.goto(`${productUrl}/recipe`);
  await page.getByLabel(/Rinde/).fill("12");
  await page.getByRole("button", { name: "Empezar receta" }).click();
  await expect(page.getByText("Borrador · v1")).toBeVisible();
  await page.getByLabel("Ingrediente", { exact: true }).selectOption({ label: "Harina" });
  await page.getByLabel("Cantidad", { exact: true }).fill("600");
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(page.getByText("Ingrediente agregado.")).toBeVisible();
  await page.getByRole("button", { name: "Activar versión" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Activar" }).click();
  await expect(page.getByText("Receta activa · v1")).toBeVisible();

  await page.goto("/purchases/new");
  await page.getByLabel("Proveedor").selectOption({ label: "Molino" });
  await page.getByRole("button", { name: "Crear compra" }).click();
  await expect(page).toHaveURL(/\/purchases\/[0-9a-f-]{36}$/);
  const add = page.getByRole("form", { name: "Agregar a la compra" });
  await add.getByLabel("Qué compraste").selectOption({ label: "Harina · Bulto 1 kg" });
  await add.getByLabel("Paquetes").fill("3");
  await add.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByText("Agregado a la compra.")).toBeVisible();
  await page.getByRole("button", { name: "Recibir compra" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Recibir" }).click();
  await expect(page.getByText(/^Recibida el/)).toBeVisible();

  await page.goto("/customers/new");
  await page.getByLabel("Nombre").fill("Cafetería Luna");
  await page.getByRole("button", { name: "Crear cliente" }).click();
  await expect(page).toHaveURL(/\/customers\/[0-9a-f-]{36}$/);
  return { productUrl };
}
