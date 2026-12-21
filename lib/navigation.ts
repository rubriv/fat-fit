import {
  LayoutDashboard, ClipboardList, CookingPot, Cookie, Wheat, Boxes, ShoppingCart, Truck, Users,
  Wallet, Receipt, FileText, BarChart3, Settings, type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Phase where the module ships; items from later phases render disabled. */
  phase: number;
  mobile?: boolean; // shown in the bottom bar
  /** Sidebar section; items without one sit at the top, "account" sits at the bottom. */
  group?: NavGroup;
};

export type NavGroup = "Operación" | "Catálogo" | "Abasto" | "Dinero" | "account";

export const NAV_GROUPS: Exclude<NavGroup, "account">[] = ["Operación", "Catálogo", "Abasto", "Dinero"];

export const CURRENT_PHASE = 7;

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Inicio", icon: LayoutDashboard, phase: 2, mobile: true },
  { href: "/orders", label: "Pedidos", icon: ClipboardList, phase: 6, mobile: true, group: "Operación" },
  { href: "/production", label: "Producción", icon: CookingPot, phase: 6, mobile: true, group: "Operación" },
  { href: "/inventory", label: "Inventario", icon: Boxes, phase: 5, mobile: true, group: "Operación" },
  { href: "/products", label: "Productos", icon: Cookie, phase: 3, group: "Catálogo" },
  { href: "/ingredients", label: "Ingredientes", icon: Wheat, phase: 3, group: "Catálogo" },
  { href: "/purchases", label: "Compras", icon: ShoppingCart, phase: 5, group: "Abasto" },
  { href: "/suppliers", label: "Proveedores", icon: Truck, phase: 3, group: "Abasto" },
  { href: "/customers", label: "Clientes", icon: Users, phase: 3, group: "Dinero" },
  { href: "/payments", label: "Pagos", icon: Wallet, phase: 7, group: "Dinero" },
  { href: "/invoices", label: "Facturas", icon: FileText, phase: 7, group: "Dinero" },
  { href: "/expenses", label: "Gastos", icon: Receipt, phase: 7, group: "Dinero" },
  { href: "/reports", label: "Reportes", icon: BarChart3, phase: 7, group: "Dinero" },
  { href: "/settings", label: "Ajustes", icon: Settings, phase: 2, group: "account" },
];

export function isAvailable(item: NavItem): boolean {
  return item.phase <= CURRENT_PHASE;
}
