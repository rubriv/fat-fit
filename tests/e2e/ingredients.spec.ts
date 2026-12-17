import { expect, test } from "@playwright/test";
import { signUpWithBusiness } from "./helpers";

test("create, find and edit an ingredient", async ({ page }) => {
  await signUpWithBusiness(page);
  await page.goto("/ingredients");
  await expect(page.getByText("Aún no hay ingredientes")).toBeVisible();

  await page.getByRole("link", { name: "Nuevo ingrediente" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Harina de trigo");
  await page.getByLabel("Unidad de inventario").selectOption("g");
  await page.getByLabel("Stock mínimo").fill("1000");
  await page.getByRole("button", { name: "Crear ingrediente" }).click();
  await expect(page).toHaveURL(/\/ingredients\/[0-9a-f-]{36}$/);

  await page.getByLabel("Stock mínimo").fill("abc");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Escribe un número válido").first()).toBeVisible();

  await page.getByLabel("Stock mínimo").fill("2000");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Ingrediente guardado.")).toBeVisible();

  await page.goto("/ingredients?q=harina");
  await expect(page.getByText("Harina de trigo")).toBeVisible();
  await expect(page.getByText("Stock bajo")).toBeVisible();
});
