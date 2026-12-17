import { expect, test } from "@playwright/test";
import { signUpWithBusiness } from "./helpers";

test("new user creates business, edit settings, sign out and back in", async ({ page }) => {
  const { email } = await signUpWithBusiness(page, "Panadería Uno");
  await expect(page.getByText("Panadería Uno").filter({ visible: true }).first()).toBeVisible();

  await page.goto("/settings");
  await page.getByLabel("Nombre").fill("Panadería Uno Renombrada");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Ajustes guardados.")).toBeVisible();

  await page.goto("/more");
  await page.getByRole("button", { name: "Cerrar sesión" }).filter({ visible: true }).last().click();
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill("Secreta123!");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Panadería Uno Renombrada").filter({ visible: true }).first()).toBeVisible();
});

test("login works without JavaScript and never puts the password in the URL", async ({ page, browser }) => {
  const { email } = await signUpWithBusiness(page, "Sin JS");
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto("/login");
  await p.getByLabel("Correo").fill(email);
  await p.getByLabel("Contraseña").fill("Secreta123!");
  await p.getByRole("button", { name: "Entrar" }).click();
  await p.waitForLoadState();
  expect(p.url()).not.toContain("Secreta");
  expect(p.url()).not.toContain("password");
  await ctx.close();
});

test("security headers are sent", async ({ request }) => {
  const res = await request.get("/login");
  const h = res.headers();
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("protected pages and exports require a session", async ({ request }) => {
  for (const url of ["/orders", "/reports/export?kind=sales"]) {
    const res = await request.get(url, { maxRedirects: 0 });
    expect([302, 303, 307, 308], url).toContain(res.status());
    expect(res.headers()["location"], url).toContain("/login");
  }
});

test("there is no public sign-up page", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("link", { name: "Crear cuenta" })).toHaveCount(0);
  await page.goto("/signup");
  await expect(page).toHaveURL(/\/login/); // protected route, no page behind it
  await expect(page.getByRole("button", { name: "Crear cuenta" })).toHaveCount(0);
});
