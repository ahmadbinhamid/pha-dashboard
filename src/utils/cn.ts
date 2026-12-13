import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Theme font sizes (globals.css), or twMerge reads text-compact as a colour.
const THEME_FONT_SIZES = [
  "compact", "2xs", "3xs", "4xs",
  "print-label", "print-heading", "print-note", "print-field",
  "print-value", "print-name", "print-section", "print-number",
];

const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: THEME_FONT_SIZES }] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
