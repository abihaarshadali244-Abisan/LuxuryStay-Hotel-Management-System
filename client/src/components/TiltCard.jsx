import { useRef } from "react";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * 3D pointer-tilt surface. The card follows the cursor in 3D space and
 * returns to rest smoothly on leave. Pointer-only, so touch simply stays flat.
 */
export default function Tilt({ children, max = 9, lift = 8, className = "", style, ...rest }) {
  const ref = useRef(null);
  const frame = useRef(0);

  const reset = () => {
    const node = ref.current;
    if (!node) return;
    cancelAnimationFrame(frame.current);
    node.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)";
  };

  const onMove = (event) => {
    if (prefersReducedMotion() || event.pointerType === "touch") return;
    const node = ref.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;

    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      node.style.transform =
        `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) ` +
        `rotateY(${(px * max).toFixed(2)}deg) translateY(-${lift}px)`;
    });
  };

  return (
    <div
      ref={ref}
      className={`tilt ${className}`.trim()}
      style={{ transformStyle: "preserve-3d", ...style }}
      onPointerMove={onMove}
      onPointerLeave={reset}
      {...rest}
    >
      {children}
    </div>
  );
}
