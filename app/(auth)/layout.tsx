import { Cookie } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10 pt-safe">
      <div className="mb-8 flex flex-col items-center gap-2 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-caramel/15 text-primary">
          <Cookie className="size-8" />
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">FatFit</h1>
        <p className="text-sm text-muted-foreground">La administración de tu repostería, en un solo lugar.</p>
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
