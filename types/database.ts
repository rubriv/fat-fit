// Generated types live in database.generated.ts (`npm run gen:types`).
export type { Database, Json, Tables, TablesInsert, TablesUpdate, Enums } from "./database.generated";
import type { Database } from "./database.generated";

export type MemberRole = Database["public"]["Enums"]["member_role"];
export type Unit = Database["public"]["Enums"]["unit"];
export type Business = Database["public"]["Tables"]["businesses"]["Row"];
