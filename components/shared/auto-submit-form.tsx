"use client";

/** GET form that re-submits as soon as one of its selects (or a month picker) changes (no "Filtrar" button needed). */
export function AutoSubmitForm({ children, ...props }: React.ComponentProps<"form">) {
  return (
    <form
      {...props}
      onChange={(e) => {
        const t = e.target;
        if (t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && t.type === "month" && t.value)) e.currentTarget.requestSubmit();
      }}
    >
      {children}
    </form>
  );
}
