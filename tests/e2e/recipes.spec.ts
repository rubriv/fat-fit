import { expect, test } from "@playwright/test";
import { createIngredient, createSupplierWithPresentation, signUpWithBusiness } from "./helpers";

test("recipe versions, costs, margins and production calculator", async ({ page }) => {
  test.setTimeout(120_000);
  await signUpWithBusiness(page);
  await createIngredient(page, "Harina", "g");
  await createIngredient(page, "Mantequilla", "g");
  await createSupplierWithPresentation(page, "Molino", "Harina", "Bulto 1 kg", "1", "kg", "30"); // 0.03/g
  await createSupplierWithPresentation(page, "Lácteos B", "Mantequilla", "Barra 1 kg", "1", "kg", "180"); // 0.18/g cheapest
  await createSupplierWithPresentation(page, "Lácteos A", "Mantequilla", "Barra 500 g", "500", "g", "100"); // 0.20/g latest

  await page.goto("/products/new");
  await page.getByLabel("Nombre del producto").fill("Galleta clásica");
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "Agregar presentación" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Nombre").fill("Caja de 12");
  await dlg.getByLabel(/Piezas/).fill("12");
  await dlg.getByLabel("Precio de venta").fill("240");
  await dlg.getByRole("button", { name: "Crear presentación" }).click();
  await expect(dlg).toBeHidden();

  await page.getByRole("link", { name: "Crear receta" }).click();
  await expect(page).toHaveURL(/\/recipe$/);
  await expect(page.getByRole("heading", { name: "Sin receta activa" })).toBeVisible();
  await page.getByLabel(/Rinde/).fill("24");
  await page.getByRole("button", { name: "Empezar receta" }).click();
  await expect(page.getByText("Borrador · v1")).toBeVisible();

  // add items; units are limited to the ingredient's dimension
  await page.getByLabel("Ingrediente", { exact: true }).selectOption({ label: "Harina" });
  await expect(page.getByLabel("Unidad", { exact: true }).locator("option")).toHaveText(["g", "kg"]);
  await page.getByLabel("Cantidad", { exact: true }).fill("1");
  await page.getByLabel("Unidad", { exact: true }).selectOption("kg");
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(page.getByText("Ingrediente agregado.")).toBeVisible();
  await page.getByLabel("Ingrediente", { exact: true }).selectOption({ label: "Mantequilla" });
  await page.getByLabel("Cantidad", { exact: true }).fill("0");
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(page.getByText("Debe ser mayor a 0")).toBeVisible();
  await page.getByLabel("Cantidad", { exact: true }).fill("250");
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  // (1000 g × 0.03 + 250 g × 0.20) / 24 = 80 / 24
  await expect(page.getByTestId("draft-cost")).toContainText("$3.33");

  await page.getByRole("button", { name: "Activar versión" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Activar" }).click();
  await expect(page.getByText("Receta activa · v1")).toBeVisible();
  await expect(page.getByTestId("unit-cost")).toHaveText("$3.33");
  // cheapest: (30 + 250 × 0.18) / 24 = 3.125
  await expect(page.getByText("$3.13")).toBeVisible();
  // Caja de 12: cost 40, price 240 -> margin 200 (83%)
  await expect(page.getByText("Margen $200.00 · 83%")).toBeVisible();

  // production calculator with no stock
  await page.getByLabel(/a producir/).fill("48");
  await page.getByRole("button", { name: "Calcular" }).click();
  await expect(page).toHaveURL(/qty=48/);
  const needed = page.getByRole("table", { name: "Ingredientes necesarios" });
  await expect(needed.getByRole("row", { name: /Harina/ })).toContainText("2 kg");
  await expect(page.getByTestId("calc-summary")).toContainText("Te faltan 2 ingrediente(s) para 48");

  // v2: more butter, compare against v1
  await page.getByRole("button", { name: "Nueva versión (copiar la activa)" }).click();
  await expect(page.getByText("Borrador · v2")).toBeVisible();
  await page.getByLabel("Cantidad de Mantequilla").fill("300");
  await page.getByLabel("Cantidad de Mantequilla").press("Enter");
  await expect(page.getByText("Cantidad actualizada.")).toBeVisible();
  await expect(page.getByTestId("draft-cost")).toContainText("▲ 12.5%");
  await page.getByRole("button", { name: "Activar versión" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Activar" }).click();
  await expect(page.getByText("Receta activa · v2")).toBeVisible();
  const history = page.getByRole("table", { name: "Historial de versiones" });
  await expect(history.getByRole("row", { name: /v1/ })).toContainText("Archivada");
  await expect(history.getByRole("row", { name: /v2/ })).toContainText("▲ 12.5%");
  if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/receta-${test.info().project.name}.png`, fullPage: true });

  // discard a draft
  await page.getByRole("button", { name: "Nueva versión (copiar la activa)" }).click();
  await expect(page.getByText("Borrador · v3")).toBeVisible();
  await page.getByRole("button", { name: "Descartar borrador" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Descartar" }).click();
  await expect(page.getByText("Borrador · v3")).toBeHidden();
  await expect(history.getByRole("row")).toHaveCount(3); // header + v2 + v1

  // product page shows the summary
  await page.getByRole("link", { name: "Galleta clásica" }).click();
  await expect(page.getByText(/Versión 2 · rinde 24 · \$3\.75 por galleta/)).toBeVisible();
});
