// Test-only: public sign-up is disabled, so tests create users the way the
// owner does in production (Supabase Auth admin). The service-role key comes
// from the LOCAL stack (`supabase status`) and is never used by the app.
import { execSync } from "node:child_process";

let cached: { url: string; serviceKey: string } | null = null;

function localAdmin() {
  if (cached) return cached;
  let url = process.env.SUPABASE_API_URL;
  let serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    const out = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const get = (k: string) => new RegExp(`^${k}="?([^"\\n]+)"?$`, "m").exec(out)?.[1];
    url = url ?? get("API_URL");
    serviceKey = serviceKey ?? get("SERVICE_ROLE_KEY");
  }
  if (!url || !serviceKey) throw new Error("Local Supabase is not running (npx supabase start)");
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url)) throw new Error("Refusing to create test users outside the local stack");
  cached = { url, serviceKey };
  return cached;
}

export const TEST_PASSWORD = "Secreta123!";

/** Creates a confirmed user and returns its email. */
export async function createTestUser(name = "Prueba E2E"): Promise<string> {
  const { url, serviceKey } = localAdmin();
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const res = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: TEST_PASSWORD, email_confirm: true, user_metadata: { full_name: name } }),
  });
  if (!res.ok) throw new Error(`admin createUser failed: ${res.status} ${await res.text()}`);
  return email;
}
