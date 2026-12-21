import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { setupBakery } from "./helpers";

test("payments, invoice tracking, expenses, reports and dashboard", async ({ page }) => {
  test.setTimeout(240_000);
  await setupBakery(page);

  // order of 2 boxes ($240): produce + deliver
  await page.goto("/orders/new");
  // typing a registered customer's exact name links it (no need to pick from the list)
  await page.getByRole("combobox", { name: "Cliente" }).fill("cafeteria luna");
  await expect(page.getByText("Cliente registrado")).toBeVisible();
  const add = page.getByRole("group", { name: "Agregar producto" });
  await add.getByLabel("Producto").selectOption({ label: "Galleta · Caja de 6 · $120.00" });
  await add.getByLabel("Cantidad").fill("2");
  await add.getByRole("button", { name: "Agregar" }).click();
  await page.getByRole("button", { name: "Crear pedido" }).click();
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
  const orderUrl = page.url();
  await expect(page.getByTestId("order-total")).toHaveText("$240.00");
  await expect(page.getByTestId("order-balance")).toHaveText("$240.00");

  // partial payment, then void it, then pay in full
  const pay = page.getByRole("form", { name: "Registrar pago" });
  await pay.getByLabel("Monto").fill("500");
  await pay.getByRole("button", { name: "Registrar pago" }).click();
  await expect(pay.getByText(/El saldo es de 240/)).toBeVisible();
  await pay.getByLabel("Monto").fill("100");
  await pay.getByRole("button", { name: "Registrar pago" }).click();
  await expect(page.getByTestId("order-balance")).toHaveText("$140.00");
  await expect(page.getByText("Pago parcial").first()).toBeVisible();
  await page.getByRole("list", { name: "Pagos" }).getByRole("button", { name: "Anular" }).click();
  await page.getByRole("dialog").getByLabel("Motivo").fill("Lo capturé mal");
  await page.getByRole("dialog").getByRole("button", { name: "Anular pago" }).click();
  await expect(page.getByTestId("order-balance")).toHaveText("$240.00");
  await expect(page.getByText("Anulado: Lo capturé mal")).toBeVisible();
  await pay.getByLabel("Forma de pago").selectOption("transfer");
  await pay.getByRole("button", { name: "Registrar pago" }).click();
  await expect(page.getByTestId("order-balance")).toHaveText("$0.00");
  await expect(page.getByText("Pagado", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Marcar como producido" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Producir" }).click();
  await expect(page.getByText("Producido", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Marcar como entregado" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Entregado" }).click();
  await expect(page.getByText("Entregado", { exact: true })).toBeVisible();

  // invoice tracking with a PDF
  const inv = page.getByRole("form", { name: "Factura" });
  await inv.getByLabel("El cliente pidió factura").check();
  await inv.getByLabel("Estado").selectOption("invoiced");
  await inv.getByRole("button", { name: "Guardar factura" }).click();
  await expect(inv.getByText("Para marcarla como facturada escribe el folio fiscal")).toBeVisible();
  await inv.getByLabel("Folio fiscal (UUID)").fill("6F9619FF-8B86-D011-B42D-00C04FC964FF");
  await inv.getByLabel("Fecha").fill("2026-12-17");
  await inv.getByRole("button", { name: "Guardar factura" }).click();
  await expect(page.getByText("Factura guardada.")).toBeVisible();
  const pdf = path.join(os.tmpdir(), `factura-${Date.now()}.pdf`);
  fs.writeFileSync(pdf, "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
  await page.getByLabel("Adjuntar PDF").setInputFiles(pdf);
  await expect(page.getByRole("link", { name: "Ver PDF" })).toBeVisible();
  await page.goto("/invoices?state=invoiced");
  await expect(page.getByRole("link", { name: /Pedido #1/ })).toContainText("PDF");

  // expense category + expense
  await page.goto("/settings/categories");
  await page.getByLabel("Nueva categoría").nth(2).fill("Servicios");
  await page.getByRole("button", { name: "Agregar" }).nth(2).click();
  await expect(page.getByText("Categoría creada.")).toBeVisible();
  await page.goto("/expenses");
  const exp = page.getByRole("form", { name: "Registrar gasto" });
  await exp.getByLabel("Descripción").fill("Gas del horno");
  await exp.getByLabel("Monto").fill("150");
  await exp.getByLabel("Categoría").selectOption({ label: "Servicios" });
  await exp.getByRole("button", { name: "Registrar gasto" }).click();
  await expect(page.getByTestId("expenses-total")).toHaveText("$150.00");

  // reports: sales 240, cost 12 cookies × $1.50 = 18, expenses 150 -> net 72
  await page.goto("/reports");
  await expect(page.getByTestId("r-sales")).toHaveText("$240.00");
  await expect(page.getByTestId("r-gross")).toHaveText("$222.00");
  await expect(page.getByTestId("r-expenses")).toHaveText("$150.00");
  await expect(page.getByTestId("r-net")).toHaveText("$72.00");
  await expect(page.getByTestId("r-paid")).toHaveText("$240.00");
  await expect(page.getByRole("table", { name: "Ventas por producto" })).toContainText("Galleta");
  const res = await page.request.get(`/reports/export?kind=sales&from=2000-01-01&to=2100-01-01`);
  expect(res.headers()["content-type"]).toContain("text/csv");
  const csv = await res.text();
  expect(csv).toContain("pedido,entregado,cliente,total,costo,utilidad");
  expect(csv).toContain("Cafetería Luna,240,18,222");

  await page.goto("/dashboard");
  await expect(page.getByTestId("d-sales-today")).toHaveText("$240.00");
  await expect(page.getByTestId("d-owed")).toHaveText("$0.00");
  const shots = process.env.SCREENSHOT_DIR;
  if (shots) {
    const name = test.info().project.name;
    await page.screenshot({ path: `${shots}/inicio-${name}.png`, fullPage: true });
    await page.goto(orderUrl);
    await expect(page.getByText("Entregado", { exact: true })).toBeVisible();
    await page.screenshot({ path: `${shots}/pedido-${name}.png`, fullPage: true });
    await page.goto("/reports");
    await expect(page.getByTestId("r-net")).toBeVisible();
    await page.screenshot({ path: `${shots}/reportes-${name}.png`, fullPage: true });
  }
});
