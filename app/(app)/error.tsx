"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <p className="font-display text-xl font-semibold">Algo salió mal</p>
      <p className="text-sm text-muted-foreground">No pudimos cargar esta sección. Intenta de nuevo.</p>
      <Button onClick={reset}>Reintentar</Button>
    </div>
  );
}
