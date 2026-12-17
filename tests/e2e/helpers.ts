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
