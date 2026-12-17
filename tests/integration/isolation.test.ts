// Tenant isolation against a real Supabase stack (Auth + PostgREST + Storage + RLS).
// User B signs in with the public anon key, exactly like the browser, and tries
// to read and write everything that belongs to user A's business.
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { TEST_PASSWORD, createTestUser } from "../support/admin-users";

function env() {
  const vars: Record<string, string> = { ...process.env } as Record<string, string>;
  const file = path.resolve(__dirname, "../../.env.local");
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split("\n")) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
      if (m && !vars[m[1]]) vars[m[1]] = m[2].replace(/^"|"$/g, "");
    }
  }
  return { url: vars.NEXT_PUBLIC_SUPABASE_URL, key: vars.NEXT_PUBLIC_SUPABASE_ANON_KEY };
}

/** Every public table/view with a business_id column, read from the generated types. */
function tenantRelations(): string[] {
  const src = fs.readFileSync(path.resolve(__dirname, "../../types/database.generated.ts"), "utf8");
  const pub = src.slice(src.indexOf('"public": {'));
  const names: string[] = [];
  const re = /"(\w+)": \{\s*Row: \{\s*([^\n]*)/g;
  for (let m = re.exec(pub); m; m = re.exec(pub)) if (m[2].includes('"business_id"')) names.push(m[1]);
  return [...new Set(names)];
}

const { url, key } = env();
type Client = SupabaseClient<Database>;

async function user(name: string) {
  const client: Client = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const email = await createTestUser(name);
  const { error } = await client.auth.signInWithPassword({ email, password: TEST_PASSWORD });
  if (error) throw error;
  const { data: bid, error: e2 } = await client.schema("app").rpc("create_business", { p_name: `Negocio ${name}` });
  if (e2 || !bid) throw e2 ?? new Error("no business");
  return { client, bid: bid as string };
}

describe.skipIf(!url || !key)("tenant isolation (real Supabase)", () => {
  let a: Awaited<ReturnType<typeof user>>;
  let b: Awaited<ReturnType<typeof user>>;
  const ids: Record<string, string> = {};
  const file = () => `${a.bid}/expenses/${ids.expense}/${ids.fileId}.pdf`;

  beforeAll(async () => {
    a = await user("a");
    b = await user("b");
    const A = a.client;
    const one = async (p: PromiseLike<{ data: unknown; error: unknown }>) => {
      const { data, error } = await p;
      if (error || !data) throw error ?? new Error("no data");
      return data as { id: string };
    };
    ids.ingredient = (await one(A.from("ingredients").insert({ business_id: a.bid, name: "Harina", base_unit: "g" }).select("id").single())).id;
    ids.supplier = (await one(A.from("suppliers").insert({ business_id: a.bid, name: "Molino" }).select("id").single())).id;
    ids.customer = (await one(A.from("customers").insert({ business_id: a.bid, name: "Cliente A" }).select("id").single())).id;
    ids.purchase = (await one(A.from("purchases").insert({ business_id: a.bid, supplier_id: ids.supplier }).select("id").single())).id;
    await one(A.from("purchase_items").insert({ business_id: a.bid, purchase_id: ids.purchase, ingredient_id: ids.ingredient, package_qty: 1, purchase_unit: "kg", packages: 2, package_price: 30 }).select("id").single());
    const received = await A.schema("app").rpc("receive_purchase", { p_purchase_id: ids.purchase });
    if (received.error) throw received.error;
    ids.order = (await one(A.from("orders").insert({ business_id: a.bid, customer_id: ids.customer } as never).select("id").single())).id;
    const cat = await one(A.from("categories").insert({ business_id: a.bid, kind: "expense", name: "Servicios" }).select("id").single());
    ids.expense = (await one(A.from("expenses").insert({ business_id: a.bid, category_id: cat.id, description: "Gas", amount: 100, payment_method: "cash" }).select("id").single())).id;
    ids.fileId = randomUUID();
    const up = await A.storage.from("receipts").upload(file(), new Blob(["%PDF-1.4"], { type: "application/pdf" }), { contentType: "application/pdf" });
    if (up.error) throw up.error;
  });

  it("A sees its own data", async () => {
    const { data } = await a.client.from("ingredient_stock").select("quantity").eq("ingredient_id", ids.ingredient).single();
    expect(Number(data?.quantity)).toBe(2000);
  });

  it("B reads nothing of A's business from any table or view", async () => {
    const relations = tenantRelations();
    expect(relations.length).toBeGreaterThan(30);
    for (const rel of relations) {
      const { data, error } = await b.client.from(rel as never).select("*").eq("business_id", a.bid).limit(1);
      expect(error, `${rel}: ${error?.message}`).toBeNull();
      expect(data, rel).toEqual([]);
    }
  });

  it("B cannot write into A's business", async () => {
    const ins = await b.client.from("ingredients").insert({ business_id: a.bid, name: "hack", base_unit: "g" });
    expect(ins.error?.message).toMatch(/row-level security/);
    const upd = await b.client.from("ingredients").update({ name: "hacked" }).eq("id", ids.ingredient).select("id");
    expect(upd.data).toEqual([]);
    const del = await b.client.from("purchase_items").delete().eq("purchase_id", ids.purchase).select("id");
    expect(del.data ?? []).toEqual([]);
    const pay = await b.client.from("payments").insert({ business_id: a.bid, order_id: ids.order, amount: 1, method: "cash" });
    expect(pay.error).not.toBeNull();
  });

  it("B cannot move its own rows into A's business", async () => {
    const { data } = await b.client.from("customers").insert({ business_id: b.bid, name: "Cliente B" }).select("id").single();
    const res = await b.client.from("customers").update({ business_id: a.bid }).eq("id", data!.id).select("id");
    expect(res.error).not.toBeNull();
  });

  it("B cannot run A's business operations", async () => {
    const calls = [
      b.client.schema("app").rpc("cancel_purchase", { p_purchase_id: ids.purchase, p_reason: "x" }),
      b.client.schema("app").rpc("record_inventory_adjustment", { p_ingredient: ids.ingredient, p_type: "waste", p_qty: 1, p_unit: "g", p_reason: "x" }),
      b.client.schema("app").rpc("produce_order", { p_order: ids.order }),
      b.client.schema("app").rpc("cancel_order", { p_order: ids.order, p_reason: "x" }),
    ];
    for (const res of await Promise.all(calls)) expect(res.error?.message).toMatch(/Not a member|not found/i);
    const { data } = await a.client.from("orders").select("status").eq("id", ids.order).single();
    expect(data?.status).toBe("pending");
  });

  it("B cannot read, list or overwrite A's files", async () => {
    const dl = await b.client.storage.from("receipts").download(file());
    expect(dl.error).not.toBeNull();
    const list = await b.client.storage.from("receipts").list(`${a.bid}/expenses/${ids.expense}`);
    expect(list.data ?? []).toEqual([]);
    const signed = await b.client.storage.from("receipts").createSignedUrl(file(), 60);
    expect(signed.error).not.toBeNull();
    const up = await b.client.storage.from("receipts").upload(`${a.bid}/expenses/${ids.expense}/${randomUUID()}.pdf`, new Blob(["x"], { type: "application/pdf" }), { contentType: "application/pdf" });
    expect(up.error).not.toBeNull();
    const ok = await a.client.storage.from("receipts").download(file());
    expect(ok.error).toBeNull();
  });

  it("A cannot delete receipts either (financial evidence)", async () => {
    await a.client.storage.from("receipts").remove([file()]);
    const still = await a.client.storage.from("receipts").download(file());
    expect(still.error).toBeNull();
  });

  it("public sign-up is disabled", async () => {
    const anon = createClient<Database>(url, key, { auth: { persistSession: false } });
    const { error } = await anon.auth.signUp({ email: `nope-${Date.now()}@example.com`, password: TEST_PASSWORD });
    expect(error?.message ?? "").toMatch(/signups not allowed|disabled/i);
  });

  it("anonymous visitors see nothing", async () => {
    const anon = createClient<Database>(url, key, { auth: { persistSession: false } });
    for (const rel of ["businesses", "orders", "ingredients", "payments"]) {
      const { data } = await anon.from(rel as never).select("*").limit(1);
      expect(data ?? [], rel).toEqual([]);
    }
  });
});
