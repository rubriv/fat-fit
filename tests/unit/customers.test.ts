import { describe, expect, it } from "vitest";
import { exactCustomer, filterCustomers, withCustomer } from "@/lib/domain/customers";
import { orderHeaderSchema } from "@/features/orders/schemas";

const list = [
  { id: "1", name: "Cafetería Luna" },
  { id: "2", name: "María López" },
  { id: "3", name: "Luis Pérez" },
  { id: "4", name: "Café Sol" },
];

describe("customer autocomplete", () => {
  it("matches ignoring case and accents, word starts first", () => {
    expect(filterCustomers(list, "lu").map((c) => c.id)).toEqual(["1", "3"]);
    expect(filterCustomers(list, "maria").map((c) => c.id)).toEqual(["2"]);
    expect(filterCustomers(list, "cafe").map((c) => c.id)).toEqual(["1", "4"]);
    expect(filterCustomers(list, "zzz")).toEqual([]);
  });
  it("links only an exact, unique name", () => {
    expect(exactCustomer(list, " cafeteria  luna ")?.id).toBe("1");
    expect(exactCustomer(list, "Cafetería")).toBeNull();
    expect(exactCustomer([...list, { id: "5", name: "Café Sol" }], "Café Sol")).toBeNull();
  });
  it("shows the typed name of an occasional customer", () => {
    type Row = { customer: { name: string } | null; customer_name: string | null };
    const row = (r: Row) => r;
    expect(withCustomer(row({ customer: null, customer_name: "Doña Rosa" })).customer?.name).toBe("Doña Rosa");
    expect(withCustomer(row({ customer: { name: "Luna" }, customer_name: null })).customer?.name).toBe("Luna");
    expect(withCustomer(row({ customer: null, customer_name: null })).customer).toBeNull();
  });
});

describe("order customer field", () => {
  it("accepts a registered customer or just a name, not neither", () => {
    expect(orderHeaderSchema.safeParse({ customer_id: "7d9f3a52-6a0e-4b8e-9a5e-2d3c1f0b9a11", customer_name: "" }).success).toBe(true);
    expect(orderHeaderSchema.safeParse({ customer_id: "", customer_name: "Doña Rosa" }).success).toBe(true);
    const r = orderHeaderSchema.safeParse({ customer_id: "", customer_name: "  " });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["customer_name"]);
  });
});
