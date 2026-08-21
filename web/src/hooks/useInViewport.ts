import { useEffect, useRef, useState } from 'react';

export interface InViewportResult<T extends HTMLElement> {
  ref: React.RefObject<T>;
  inView: boolean;
}

/**
 * Lazy-mount helper: returns `true` once the observed element scrolls into view.
 * Disconnects immediately after first intersection (load-once semantics).
 */
export function useInViewport<T extends HTMLElement = HTMLDivElement>(
  options: IntersectionObserverInit = { rootMargin: '240px', threshold: 0.1 },
): InViewportResult<T> {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      });
    }, options);
    observer.observe(el);
    return () => observer.disconnect();
    // options is treated as stable per call site
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.rootMargin, options.threshold]);

  return { ref, inView };
}

export default useInViewport;
