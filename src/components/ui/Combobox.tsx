import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Loader2, Plus, Search, X } from "lucide-react";
import { cn } from "@/utils/cn";

export interface ComboboxOption {
  value: string;
  label: string;
  // Muted second line, e.g. an email.
  description?: string;
}

interface ComboboxProps {
  options: (string | ComboboxOption)[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  className?: string;
  /** Allow the user to enter a value that isn't in `options`. */
  allowCustom?: boolean;
  /** Label for a row that resets the value to "", shown only when set. */
  clearLabel?: string;
  /** Trigger text when the value isn't among the loaded options. */
  valueLabel?: string;
  /** Server-side search: gets each query and turns local filtering off. */
  onSearch?: (query: string) => void;
  /** Results for the current query are still on their way. */
  loading?: boolean;
  onOpenChange?: (open: boolean) => void;
  // Small caption above the options.
  heading?: string;
  emptyText?: string;
  /** Offered when nothing matches, e.g. creating the missing record. */
  emptyAction?: { label: string; icon?: React.ReactNode; onSelect: (query: string) => void };
}

const toOption = (o: string | ComboboxOption): ComboboxOption => (typeof o === "string" ? { value: o, label: o } : o);

export function Combobox({
  options,
  value,
  onChange,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  disabled = false,
  className,
  allowCustom = false,
  clearLabel,
  valueLabel,
  onSearch,
  loading = false,
  onOpenChange,
  heading,
  emptyText = "No results",
  emptyAction,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  const remote = Boolean(onSearch);

  const items = React.useMemo(() => options.map(toOption), [options]);
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || remote) return items;
    return items.filter((o) => o.label.toLowerCase().includes(q));
  }, [items, query, remote]);

  const trimmedQuery = query.trim();
  const showCustomOption =
    allowCustom &&
    trimmedQuery.length > 0 &&
    !items.some((o) => o.label.toLowerCase() === trimmedQuery.toLowerCase());

  const selectedLabel = valueLabel ?? items.find((o) => o.value === value)?.label ?? value;

  function changeQuery(next: string) {
    setQuery(next);
    onSearch?.(next);
  }

  function handleSelect(opt: string) {
    onChange(opt);
    handleOpenChange(false);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    onOpenChange?.(next);
    changeQuery("");
    if (next) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-10 w-full items-center justify-between rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-(--shadow-input)",
            "outline-none! focus-visible:border-accent focus-visible:shadow-(--shadow-input-focus)",
            "disabled:cursor-not-allowed disabled:opacity-50",
            value ? "text-fg" : "text-fg/45",
            className,
          )}
        >
          <span className="truncate">{selectedLabel || placeholder}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={4}
          align="start"
          className={cn(
            // NOTE: min width so a narrow column (e.g. model code) can't crop the search.
            "z-50 w-(--radix-popover-trigger-width) min-w-56 max-w-(--radix-popover-content-available-width)",
            "overflow-hidden rounded-lg border border-border bg-card shadow-lg",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
            "data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
          )}
        >
          <div className="p-2">
            <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 h-9 transition-shadow duration-150 focus-within:border-accent focus-within:shadow-(--shadow-input-focus)">
              <Search className="h-3.5 w-3.5 shrink-0 text-fg/40" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => changeQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  if (showCustomOption) {
                    handleSelect(trimmedQuery);
                    // While loading, the list may belong to an older query.
                  } else if (!loading && filtered.length > 0) {
                    handleSelect(filtered[0].value);
                  }
                }}
                placeholder={searchPlaceholder}
                className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none! placeholder:text-fg/40"
              />
              {loading && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-fg/40" />}
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1">
            {clearLabel && value && !trimmedQuery && (
              <button
                type="button"
                onClick={() => handleSelect("")}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                  "text-fg/60 hover:bg-accent/10 hover:text-fg",
                )}
              >
                <X className="h-3.5 w-3.5 shrink-0" />
                <span className="flex-1 truncate text-left">{clearLabel}</span>
              </button>
            )}
            {showCustomOption && (
              <button
                type="button"
                onClick={() => handleSelect(trimmedQuery)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                  "text-accent hover:bg-accent/10",
                )}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span className="flex-1 truncate text-left">Use "{trimmedQuery}"</span>
              </button>
            )}
            {heading && filtered.length > 0 && (
              <div className="px-2 pb-1 pt-1.5 text-2xs font-semibold uppercase tracking-wider text-fg/40">{heading}</div>
            )}
            {filtered.length === 0 && !showCustomOption ? (
              <div className="px-2 py-3 text-center text-xs text-fg/45">
                {loading ? "Searching…" : emptyText}
                {emptyAction && !loading && (
                  <button
                    type="button"
                    onClick={() => {
                      emptyAction.onSelect(trimmedQuery);
                      handleOpenChange(false);
                    }}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-accent transition-colors hover:bg-accent/10"
                  >
                    {emptyAction.icon}
                    {emptyAction.label}
                  </button>
                )}
              </div>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelect(opt.value)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                    "hover:bg-accent/10 hover:text-fg",
                    opt.value === value ? "bg-accent/10 font-medium text-fg" : "text-fg/80",
                  )}
                >
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block truncate">{opt.label}</span>
                    {opt.description && <span className="block truncate text-xs font-normal text-fg/45">{opt.description}</span>}
                  </span>
                  {opt.value === value && <Check className="h-3.5 w-3.5 shrink-0 text-accent" />}
                </button>
              ))
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
