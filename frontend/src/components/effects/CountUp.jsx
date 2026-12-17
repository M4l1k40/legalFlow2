import { useEffect, useRef } from 'react';

/** Nombre qui s'incrémente jusqu'à `to` à l'apparition (valeur finale rendue côté serveur / sans animation). */
export default function CountUp({ to, duration = 1400, suffix = '', className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof IntersectionObserver === 'undefined') return undefined;
    let frame = 0;
    element.textContent = `0${suffix}`;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now) => {
          const progress = Math.min(1, (now - start) / duration);
          element.textContent = `${Math.round(to * (1 - (1 - progress) ** 3))}${suffix}`;
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, duration, suffix]);

  return <span ref={ref} className={className}>{to}{suffix}</span>;
}
