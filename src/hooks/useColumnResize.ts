import { useCallback, useRef } from "react";

interface UseColumnResizeOptions {
  onResize: (width: number) => void;
  minWidth?: number;
  maxWidth?: number;
  // Start width if the element hasn't rendered with a real width yet.
  fallbackWidth?: number;
}

// Window listeners, not React state: no re-render needed per pixel dragged.
export function useColumnResize<T extends HTMLElement>({
  onResize,
  minWidth = 160,
  maxWidth = 600,
  fallbackWidth,
}: UseColumnResizeOptions) {
  const elementRef = useRef<T | null>(null);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = elementRef.current?.getBoundingClientRect().width ?? fallbackWidth ?? minWidth;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const next = Math.min(maxWidth, Math.max(minWidth, startWidth + (moveEvent.clientX - startX)));
        onResize(next);
      };
      const handleMouseUp = () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [onResize, minWidth, maxWidth, fallbackWidth],
  );

  return { elementRef, onMouseDown };
}
