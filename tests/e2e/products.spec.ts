import path from "node:path";
import { expect, test } from "@playwright/test";
import { signUpWithBusiness } from "./helpers";

test("product with variants, packaging and photo", async ({ page }) => {
  await signUpWithBusiness(page);

  // packaging supply
  await page.goto("/ingredients/new");
  await page.getByLabel("Nombre", { exact: true }).fill("Caja para 12");
  await page.getByLabel("Tipo").selectOption("packaging");
  await page.getByLabel("Unidad de inventario").selectOption("pcs");
  await page.getByRole("button", { name: "Crear ingrediente" }).click();
  await expect(page).toHaveURL(/\/ingredients\/[0-9a-f-]{36}$/);

  await page.goto("/products/new");
  await page.getByLabel("Nombre del producto").fill("Galleta de chispas");
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);

  await page.getByRole("button", { name: "Agregar presentación" }).click();
  let dlg = page.getByRole("dialog");
  await dlg.getByLabel("Nombre").fill("Caja de 12");
  await dlg.getByLabel(/Piezas/).fill("12");
  await dlg.getByLabel("Precio de venta").fill("240");
  await dlg.getByRole("button", { name: "Crear presentación" }).click();
  await expect(dlg).toBeHidden();
  await expect(page.getByText("12 galletas")).toBeVisible();

  await page.getByRole("button", { name: "Agregar presentación" }).click();
  dlg = page.getByRole("dialog");
  await dlg.getByLabel("Nombre").fill("Caja de 6");
  await dlg.getByLabel(/Piezas/).fill("6");
  await dlg.getByLabel("Precio de venta").fill("-5");
  await dlg.getByRole("button", { name: "Crear presentación" }).click();
  await expect(dlg.getByText("No puede ser menor a 0")).toBeVisible();
  await dlg.getByLabel("Precio de venta").fill("130");
  await dlg.getByRole("button", { name: "Crear presentación" }).click();
  await expect(dlg).toBeHidden();
  await expect(page.getByText("6 galletas")).toBeVisible();

  const box12 = page.locator("li").filter({ hasText: "Caja de 12" });
  await box12.getByLabel("Empaque").selectOption({ label: "Caja para 12 (pzas)" });
  await box12.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByText("Empaque agregado.")).toBeVisible();
  await expect(box12.getByText("Caja para 12 × 1 pzas")).toBeVisible();

  await page.getByLabel("Imagen del producto").setInputFiles(path.join(__dirname, "../../public/icon-512.png"));
  await expect(page.getByText("Imagen actualizada.")).toBeVisible();
  await expect(page.getByRole("img", { name: "Galleta de chispas" })).toBeVisible();

  if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/producto-${test.info().project.name}.png`, fullPage: true });

  await page.goto("/products");
  await expect(page.getByText("2 presentaciones · desde $130.00")).toBeVisible();
});
