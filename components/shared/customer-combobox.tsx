"use client";

import { useId, useMemo, useState } from "react";
import { Check, UserRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { exactCustomer, filterCustomers } from "@/lib/domain/customers";

type Customer = { id: string; name: string };

/**
 * Customer field with autocomplete. Picking (or typing exactly) a registered
 * customer sends `customer_id`; any other text is kept as an occasional
 * customer's name in `customer_name`.
 */
export function CustomerCombobox({
  customers,
  defaultId,
  defaultName,
  invalid,
}: {
  customers: Customer[];
  defaultId: string | null;
  defaultName: string | null;
  invalid?: boolean;
}) {
  const listId = useId();
  const hintId = useId();
  const initial = customers.find((c) => c.id === defaultId) ?? null;
  const [text, setText] = useState(initial?.name ?? defaultName ?? "");
  const [selected, setSelected] = useState<Customer | null>(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = useMemo(() => filterCustomers(customers, text), [customers, text]);
  const showList = open && matches.length > 0 && !(selected && matches.length === 1 && matches[0].id === selected.id);

  function choose(c: Customer) {
    setSelected(c);
    setText(c.name);
    setOpen(false);
    setActive(-1);
  }

  return (
    <div className="relative">
      <input type="hidden" name="customer_id" value={selected?.id ?? ""} />
      <Input
        id="customer_name"
        name="customer_name"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        aria-describedby={hintId}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        placeholder="Busca un cliente o escribe un nombre"
        value={text}
        onChange={(e) => {
          const v = e.target.value;
          setText(v);
          setSelected(exactCustomer(customers, v));
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((i) => Math.min(i + 1, matches.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter" && showList && active >= 0) {
            e.preventDefault();
            choose(matches[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {showList ? (
        <ul id={listId} role="listbox" aria-label="Clientes" className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-border bg-card p-1.5 shadow-[0_12px_32px_rgba(26,23,20,0.12)]">
          {matches.map((c, i) => (
            <li
              key={c.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={selected?.id === c.id}
              // mousedown, not click: keeps focus so blur doesn't close the list first
              onMouseDown={(e) => {
                e.preventDefault();
                choose(c);
              }}
              className={cn("flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-[15px]", i === active ? "bg-accent" : "hover:bg-accent/60")}
            >
              <UserRound className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">{c.name}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p id={hintId} className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground" aria-live="polite">
        {selected ? (
          <><Check className="size-3.5 text-success" aria-hidden="true" /> Cliente registrado</>
        ) : text.trim() ? (
          "Cliente ocasional: solo se guarda el nombre en este pedido."
        ) : null}
      </p>
    </div>
  );
}
