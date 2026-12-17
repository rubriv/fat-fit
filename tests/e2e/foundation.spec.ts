import { expect, test } from "@playwright/test";
import { signUpWithBusiness } from "./helpers";

test("sign up, create business, edit settings, sign out and back in", async ({ page }) => {
  const { email } = await signUpWithBusiness(page, "Panadería Uno");
  await expect(page.getByRole("banner")).toContainText("Panadería Uno");

  await page.goto("/settings");
  await page.getByLabel("Nombre").fill("Panadería Uno Renombrada");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Ajustes guardados.")).toBeVisible();

  await page.goto("/more");
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill("Secreta123!");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("banner")).toContainText("Panadería Uno Renombrada");
});
