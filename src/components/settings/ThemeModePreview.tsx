import type { ThemeMode } from "@/hooks";

// Literal zinc/white so each miniature keeps its look in either app theme.
export function ThemeModePreview({ mode }: { mode: ThemeMode }) {
  if (mode === "light") {
    return (
      <div className="flex h-full flex-col justify-between bg-zinc-100 p-2.5">
        <div className="flex items-center justify-between">
          <div className="h-3 w-16 rounded bg-zinc-300" />
          <div className="h-4 w-4 rounded-full bg-amber-400" />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[0, 1].map((i) => (
            <div key={i} className="rounded border border-zinc-200 bg-white p-1">
              <div className="mb-1 h-2 w-8 rounded bg-zinc-200" />
              <div className="h-3 w-12 rounded bg-zinc-800" />
            </div>
          ))}
        </div>
        <div className="h-3 w-3/4 rounded bg-zinc-200" />
      </div>
    );
  }
  if (mode === "dark") {
    return (
      <div className="flex h-full flex-col justify-between bg-zinc-950 p-2.5">
        <div className="flex items-center justify-between">
          <div className="h-3 w-16 rounded bg-zinc-700" />
          <div className="h-4 w-4 rounded-full bg-indigo-400" />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[0, 1].map((i) => (
            <div key={i} className="rounded border border-zinc-800 bg-zinc-900 p-1">
              <div className="mb-1 h-2 w-8 rounded bg-zinc-700" />
              <div className="h-3 w-12 rounded bg-zinc-200" />
            </div>
          ))}
        </div>
        <div className="h-3 w-3/4 rounded bg-zinc-800" />
      </div>
    );
  }
  return (
    <div className="flex h-full">
      <div className="flex w-1/2 flex-col justify-between border-r border-zinc-300 bg-zinc-100 p-2">
        <div className="h-2 w-10 rounded bg-zinc-300" />
        <div className="rounded border border-zinc-200 bg-white p-1">
          <div className="h-2 w-6 rounded bg-zinc-800" />
        </div>
        <div className="h-2 w-full rounded bg-zinc-200" />
      </div>
      <div className="flex w-1/2 flex-col justify-between bg-zinc-950 p-2">
        <div className="h-2 w-10 rounded bg-zinc-700" />
        <div className="rounded border border-zinc-800 bg-zinc-900 p-1">
          <div className="h-2 w-6 rounded bg-zinc-200" />
        </div>
        <div className="h-2 w-full rounded bg-zinc-800" />
      </div>
    </div>
  );
}
