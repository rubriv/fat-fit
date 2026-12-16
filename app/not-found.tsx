import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="font-display text-5xl font-semibold">404</p>
      <p className="text-muted-foreground">Esta página no existe o todavía no está disponible.</p>
      <Button asChild><Link href="/dashboard">Ir al inicio</Link></Button>
    </main>
  );
}
