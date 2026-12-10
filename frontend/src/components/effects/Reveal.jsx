import { useEffect, useRef } from 'react';

/**
 * Fait apparaître son contenu (fondu + glissement) quand il entre dans l'écran.
 * Aucun état React : on pose un attribut sur l'élément, donc aucun re-rendu et aucun clignotement.
 */
export default function Reveal({ as: Tag = 'div', delay = 0, direction, className = '', children, ...rest }) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      element.dataset.shown = 'true';
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.dataset.shown = 'true';
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag ref={ref} style={{ '--reveal-delay': `${delay}ms` }} className={`reveal ${direction === 'left' ? 'reveal-left' : ''} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
