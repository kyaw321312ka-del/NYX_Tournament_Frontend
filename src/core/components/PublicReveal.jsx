import { useEffect, useRef, useState } from "react";

function getInitialVisibility() {
  if (typeof window === "undefined") return true;
  if (typeof window.IntersectionObserver === "undefined") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Reveals a public-page section once it scrolls into view.
 * The content stays in the accessibility tree and is shown immediately when
 * motion is reduced or IntersectionObserver is unavailable.
 */
export default function PublicReveal({
  as: Component = "div",
  children,
  className = "",
  delay = 0,
  style,
  ...props
}) {
  const nodeRef = useRef(null);
  const [isVisible, setIsVisible] = useState(getInitialVisibility);

  useEffect(() => {
    if (isVisible) return undefined;

    const node = nodeRef.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible]);

  return (
    <Component
      ref={nodeRef}
      className={`nyx-reveal-item ${isVisible ? "is-visible" : ""} ${className}`.trim()}
      style={{ ...style, "--nyx-reveal-delay": `${delay}ms` }}
      {...props}
    >
      {children}
    </Component>
  );
}
