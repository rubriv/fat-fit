import { expect, test, type Page } from "@playwright/test";
import { setupBakery } from "./helpers";

async function harinaStock(page: Page) {
  await page.goto("/inventory");
  await page.getByRole("link", { name: /Harina/ }).click();
  return page.getByTestId("stock-total");
}

test("advance production, order from stock + production, deliver and cancel", async ({ page }) => {
  test.setTimeout(180_000);
  await setupBakery(page);

  // advance batch: 12 planned, 10 came out well
  await page.goto("/production");
  await page.getByLabel("Producto").selectOption({ label: "Galleta (rinde 12)" });
  await page.getByLabel("Piezas").fill("12");
  await page.getByRole("button", { name: "Revisar" }).click();
  await expect(page.getByRole("table", { name: "Ingredientes para la tanda" })).toContainText("600 g");
  await page.getByLabel(/que salieron bien/).fill("10");
  await page.getByRole("button", { name: "Registrar producción" }).click();
  await expect(page).toHaveURL(/\/production\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId("produced")).toHaveText("10");
  await expect(page.getByTestId("batch-unit-cost")).toHaveText("$1.80"); // $18 / 10
  const firstBatch = page.url();

  // order: 3 boxes of 6 = 18 cookies -> 10 from stock + 8 produced
  await page.goto("/orders/new");
  await page.getByRole("button", { name: "Crear pedido" }).click();
  await expect(page.getByText("Escribe el nombre del cliente", { exact: true })).toBeVisible();
  // autocomplete: type part of the name, pick the registered customer
  await page.getByRole("combobox", { name: "Cliente" }).fill("luna");
  await page.getByRole("option", { name: "Cafetería Luna" }).click();
  await expect(page.getByRole("combobox", { name: "Cliente" })).toHaveValue("Cafetería Luna");
  await expect(page.getByText("Cliente registrado")).toBeVisible();
  await page.getByLabel("Entrega").fill("2030-01-15T16:30");
  await page.getByLabel("Notas").fill("Dedicatoria: Feliz cumple");
  // customer, delivery and products are captured on the same screen
  const add = page.getByRole("group", { name: "Agregar producto" });
  await add.getByLabel("Producto").selectOption({ label: "Galleta · Caja de 6 · $120.00" });
  await expect(add.getByLabel("Precio")).toHaveValue("120");
  await add.getByLabel("Cantidad").fill("2");
  await add.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByRole("list", { name: "Productos del pedido" })).toContainText("2 × Galleta · Caja de 6");
  // edit the line: quantity and a note for this product
  await page.getByRole("button", { name: "Editar Galleta · Caja de 6" }).click();
  const edit = page.getByRole("group", { name: "Editar producto" });
  await edit.getByLabel("Cantidad").fill("3");
  await edit.getByLabel(/Nota/).fill("Sin nuez");
  await edit.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("list", { name: "Productos del pedido" })).toContainText("3 × Galleta · Caja de 6");
  await expect(page.getByRole("list", { name: "Productos del pedido" })).toContainText("Sin nuez");
  await expect(page.getByTestId("new-order-total")).toHaveText("$360.00");
  await page.getByRole("button", { name: "Crear pedido" }).click();
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
  const orderUrl = page.url();
  await expect(page.getByText(/Entrega .*15 de ene.*16:30/)).toBeVisible();
  await expect(page.getByTestId("order-total")).toHaveText("$360.00");
  await expect(page.getByRole("list", { name: "Productos del pedido" })).toContainText("Sin nuez");
  await expect(page.getByRole("list", { name: "Piezas del pedido" })).toContainText("10 listas · producir 8");

  await page.getByRole("button", { name: "Marcar como producido" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Producir" }).click();
  await expect(page.getByText("Producido", { exact: true })).toBeVisible();
  // cost = 10 × 1.80 + 8 cookies × (600 g / 12) × $0.03 = 18 + 12
  await expect(page.getByTestId("order-cost")).toHaveText("$30.00");
  await expect(page.getByTestId("order-profit")).toHaveText("$330.00 (92%)");
  await expect(page.getByRole("list", { name: "Surtido" })).toContainText("10 de piezas listas + 8 en la tanda #2");
  await expect(page.getByRole("form", { name: "Agregar al pedido" })).toHaveCount(0);

  // the advance batch can no longer be voided (its cookies were sold)
  await page.goto(firstBatch);
  await expect(page.getByRole("button", { name: "Anular tanda" })).toHaveCount(0);

  await page.goto(orderUrl);
  await page.getByRole("button", { name: "Marcar como entregado" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Entregado" }).click();
  await expect(page.getByText("Entregado", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancelar pedido" })).toHaveCount(0);

  // 3000 - 600 - 400
  await expect(await harinaStock(page)).toHaveText("2 kg");

  // second order, for an occasional customer typed by name: produced then cancelled, ingredients go back
  await page.goto("/orders/new");
  await page.getByRole("combobox", { name: "Cliente" }).fill("Doña Rosa");
  await expect(page.getByRole("listbox", { name: "Clientes" }).getByRole("option")).toHaveCount(0);
  await expect(page.getByText(/Cliente ocasional/)).toBeVisible();
  // an order needs at least one product
  await page.getByRole("button", { name: "Crear pedido" }).click();
  await expect(page.getByText("Agrega al menos un producto")).toBeVisible();
  await page.getByRole("group", { name: "Agregar producto" }).getByLabel("Producto").selectOption({ label: "Galleta · Caja de 6 · $120.00" });
  await page.getByRole("group", { name: "Agregar producto" }).getByRole("button", { name: "Agregar" }).click();
  await page.getByRole("button", { name: "Crear pedido" }).click();
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Doña Rosa").first()).toBeVisible();
  // editing the order's details is tucked away on the detail page
  await page.getByText("Editar datos del pedido").click();
  await expect(page.getByRole("combobox", { name: "Cliente" })).toHaveValue("Doña Rosa");
  await expect(page.getByTestId("order-total")).toHaveText("$120.00");
  await page.getByRole("button", { name: "Marcar como producido" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Producir" }).click();
  await expect(page.getByText("Producido", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cancelar pedido" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Motivo").selectOption("Lo canceló el cliente");
  await dlg.getByLabel(/Detalles/).fill("Ya no lo quiso");
  await dlg.getByRole("button", { name: "Sí, cancelar pedido" }).click();
  await expect(dlg.getByText("Elige qué hacer con los ingredientes")).toBeVisible();
  await dlg.getByLabel(/Regresarlos al inventario/).check();
  await dlg.getByRole("button", { name: "Sí, cancelar pedido" }).click();
  await expect(page.getByText(/Ingredientes regresados/)).toBeVisible();
  await expect(await harinaStock(page)).toHaveText("2 kg");
  await page.goto("/orders?state=all&q=rosa");
  await expect(page.getByText(/· Doña Rosa/)).toBeVisible();

  // void an advance batch recorded by mistake
  await page.goto("/production");
  await page.getByLabel("Producto").selectOption({ label: "Galleta (rinde 12)" });
  await page.getByLabel("Piezas").fill("12");
  await page.getByRole("button", { name: "Revisar" }).click();
  await page.getByRole("button", { name: "Registrar producción" }).click();
  await expect(page).toHaveURL(/\/production\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "Anular tanda" }).click();
  await page.getByRole("dialog").getByLabel("Motivo").fill("La capturé dos veces");
  await page.getByRole("dialog").getByRole("button", { name: "Anular tanda" }).click();
  await expect(page.getByText(/Motivo: La capturé dos veces/)).toBeVisible();
  await expect(await harinaStock(page)).toHaveText("2 kg");
});
