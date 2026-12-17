import { expect, test } from "@playwright/test";
import { signUpWithBusiness } from "./helpers";

test("customer with fiscal profiles", async ({ page }) => {
  await signUpWithBusiness(page);
  await page.goto("/customers/new");
  await page.getByLabel("Nombre").fill("Cafetería La Esquina");
  await page.getByLabel("Correo").fill("no-es-correo");
  await page.getByRole("button", { name: "Crear cliente" }).click();
  await expect(page.getByText("Correo no válido")).toBeVisible();
  await expect(page.getByLabel("Nombre")).toHaveValue("Cafetería La Esquina"); // value kept after error
  await page.getByLabel("Correo").fill("compras@laesquina.mx");
  await page.getByRole("button", { name: "Crear cliente" }).click();
  await expect(page).toHaveURL(/\/customers\/[0-9a-f-]{36}$/);

  await page.getByRole("button", { name: "Agregar datos fiscales" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("RFC").fill("abc");
  await dlg.getByRole("button", { name: "Guardar" }).click();
  await expect(dlg.getByText(/RFC no válido/)).toBeVisible();
  await dlg.getByLabel("RFC").fill("ces120101ab1");
  await dlg.getByLabel("Código postal fiscal").fill("64000");
  await dlg.getByLabel("Razón social").fill("Cafetería La Esquina SA de CV");
  await dlg.getByLabel("Régimen fiscal").selectOption("601");
  await dlg.getByLabel("Uso de CFDI").selectOption("G03");
  await dlg.getByRole("button", { name: "Guardar" }).click();
  await expect(dlg).toBeHidden();
  await expect(page.getByText("CES120101AB1")).toBeVisible();
  await expect(page.getByText("Por defecto")).toBeVisible();

  await page.goto("/customers?q=esquina");
  await expect(page.getByText("Cafetería La Esquina")).toBeVisible();
  await expect(page.getByText("CES120101AB1")).toBeVisible();
});

test("another business cannot open my records", async ({ page, browser }) => {
  await signUpWithBusiness(page, "Negocio A");
  await page.goto("/customers/new");
  await page.getByLabel("Nombre").fill("Cliente privado de A");
  await page.getByRole("button", { name: "Crear cliente" }).click();
  await expect(page).toHaveURL(/\/customers\/[0-9a-f-]{36}$/);
  const url = page.url();

  const other = await browser.newContext();
  const pageB = await other.newPage();
  await signUpWithBusiness(pageB, "Negocio B");
  await pageB.goto(url);
  await expect(pageB.getByText("Esta página no existe")).toBeVisible();
  await pageB.goto("/customers?status=all");
  await expect(pageB.getByText("Aún no hay clientes")).toBeVisible();
  await other.close();
});

test("categories can be created and used", async ({ page }) => {
  await signUpWithBusiness(page);
  await page.goto("/settings/categories");
  // cards are Productos, Ingredientes, Gastos
  await page.getByLabel("Nueva categoría").nth(1).fill("Lácteos");
  await page.getByRole("button", { name: "Agregar" }).nth(1).click();
  await expect(page.getByText("Categoría creada.")).toBeVisible();
  await page.goto("/ingredients/new");
  await expect(page.getByLabel("Categoría").locator("option", { hasText: "Lácteos" })).toHaveCount(1);
});
