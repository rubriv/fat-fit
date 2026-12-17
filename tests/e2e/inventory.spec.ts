import { expect, test } from "@playwright/test";
import { createIngredient, createSupplierWithPresentation, signUpWithBusiness } from "./helpers";

function isoInDays(days: number) {
  const d = new Date(Date.now() + days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

test("purchase, receive into lots, waste and alerts", async ({ page }) => {
  test.setTimeout(120_000);
  await signUpWithBusiness(page);
  const harinaUrl = await createIngredient(page, "Harina", "g");
  await page.goto(harinaUrl);
  await page.getByLabel("Stock mínimo").fill("5000");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Ingrediente guardado.")).toBeVisible();
  await createIngredient(page, "Mantequilla", "g");
  await createSupplierWithPresentation(page, "Molino", "Harina", "Bulto 1 kg", "1", "kg", "30");

  await page.goto("/purchases/new");
  await page.getByLabel("Proveedor").selectOption({ label: "Molino" });
  await page.getByLabel("Folio / ticket").fill("F-100");
  await page.getByRole("button", { name: "Crear compra" }).click();
  await expect(page).toHaveURL(/\/purchases\/[0-9a-f-]{36}$/);

  const add = page.getByRole("form", { name: "Agregar a la compra" });
  await add.getByLabel("Qué compraste").selectOption({ label: "Harina · Bulto 1 kg" });
  await expect(add.getByLabel("Precio por paquete")).toHaveValue("30");
  await add.getByLabel("Paquetes").fill("3");
  await add.getByLabel("Precio por paquete").fill("28");
  await add.getByLabel("IVA").selectOption("0.16");
  await add.getByLabel("Lote (opcional)").fill("L-1");
  await add.getByLabel("Caduca (opcional)").fill(isoInDays(3));
  await expect(add.getByTestId("line-preview")).toHaveText("Importe $97.44");
  await add.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByText("Agregado a la compra.")).toBeVisible();

  await add.getByLabel("Qué compraste").selectOption({ label: "Otro ingrediente (sin presentación registrada)" });
  await add.getByLabel("Ingrediente").selectOption({ label: "Mantequilla" });
  await add.getByLabel("Contenido por paquete").fill("500");
  await add.getByLabel("Paquetes").fill("2");
  await add.getByLabel("Precio por paquete").fill("100");
  await add.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByTestId("purchase-total")).toHaveText("$297.44");
  await page.getByRole("button", { name: "Quitar Mantequilla" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Quitar" }).click();
  await expect(page.getByTestId("purchase-total")).toHaveText("$97.44");

  await page.getByRole("button", { name: "Recibir compra" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Recibir" }).click();
  await expect(page.getByText(/^Recibida el/)).toBeVisible();
  // 84 / 3000 g (IVA is not a cost by default)
  await expect(page.getByText("Costo real $0.028/g")).toBeVisible();
  await expect(page.getByRole("button", { name: "Recibir compra" })).toHaveCount(0);

  await page.goto("/inventory");
  await expect(page.getByRole("list", { name: "Stock bajo" })).toContainText("Harina");
  await expect(page.getByRole("list", { name: "Por caducar" })).toContainText("Harina · L-1");
  await page.getByRole("link", { name: /Harina/ }).last().click();
  await expect(page.getByTestId("stock-total")).toHaveText("3 kg");
  await expect(page.getByRole("list", { name: "Movimientos" })).toContainText("Compra recibida");

  const adj = page.getByRole("form", { name: "Registrar movimiento" });
  await adj.getByLabel("Cantidad").fill("200");
  await adj.getByLabel("Motivo").fill("se mojó la bolsa");
  await adj.getByRole("button", { name: "Registrar" }).click();
  await expect(page.getByText("Movimiento registrado.")).toBeVisible();
  await expect(page.getByTestId("stock-total")).toHaveText("2.8 kg");
  await expect(page.getByRole("list", { name: "Movimientos" })).toContainText("se mojó la bolsa");

  await adj.getByLabel("Cantidad").fill("10");
  await adj.getByLabel("Unidad").selectOption("kg");
  await adj.getByLabel("Motivo").fill("prueba");
  await adj.getByRole("button", { name: "Registrar" }).click();
  await expect(adj.getByText("No hay tanto en inventario")).toBeVisible();
  await expect(page.getByTestId("stock-total")).toHaveText("2.8 kg");

  // recipes now use the real purchase cost
  await expect(page.getByText("Costo actual para recetas").locator("..")).toContainText("$0.028/g");
});

test("cancel a pending purchase", async ({ page }) => {
  await signUpWithBusiness(page);
  await page.goto("/suppliers/new");
  await page.getByLabel("Nombre comercial").fill("Abarrotes");
  await page.getByRole("button", { name: "Crear proveedor" }).click();
  await expect(page).toHaveURL(/\/suppliers\/[0-9a-f-]{36}$/);

  await page.goto("/purchases/new");
  await page.getByLabel("Proveedor").selectOption({ label: "Abarrotes" });
  await page.getByRole("button", { name: "Crear compra" }).click();
  await expect(page).toHaveURL(/\/purchases\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "Recibir compra" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Recibir" }).click();
  await expect(page.getByText("Agrega al menos un ingrediente antes de recibir.")).toBeVisible();

  await page.getByRole("button", { name: "Cancelar compra" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByRole("button", { name: "Cancelar compra" }).click();
  await expect(dlg.getByText("Escribe el motivo")).toBeVisible();
  await dlg.getByLabel("Motivo").fill("Pedido duplicado");
  await dlg.getByRole("button", { name: "Cancelar compra" }).click();
  await expect(page.getByText("Motivo: Pedido duplicado")).toBeVisible();

  await page.goto("/purchases?state=cancelled");
  await expect(page.getByRole("link", { name: /Abarrotes/ })).toBeVisible();
});
