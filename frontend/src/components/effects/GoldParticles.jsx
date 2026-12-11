import { useEffect, useRef } from 'react';

/** Poussière d'or qui monte lentement (canvas léger, en pause hors écran et si l'utilisateur réduit les animations). */
export default function GoldParticles({ count = 42, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = true;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    const spawn = (initial) => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : height + 10,
      r: 0.6 + Math.random() * 1.8,
      speed: 0.12 + Math.random() * 0.4,
      drift: (Math.random() - 0.5) * 0.25,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.6
    });
    let particles = [];

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      width = box.width;
      height = box.height;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      particles = Array.from({ length: count }, () => spawn(true));
    };
    resize();

    const draw = (time) => {
      frame = requestAnimationFrame(draw);
      if (!visible) return;
      context.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.y -= p.speed;
        p.x += p.drift + Math.sin(time / 1500 + p.phase) * 0.12;
        if (p.y < -10) particles[i] = spawn(false);
        const twinkle = 0.55 + 0.45 * Math.sin(time / 600 + p.phase);
        const gradient = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        gradient.addColorStop(0, `rgba(243,220,160,${p.alpha * twinkle})`);
        gradient.addColorStop(1, 'rgba(212,166,74,0)');
        context.fillStyle = gradient;
        context.beginPath();
        context.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        context.fill();
      }
    };
    frame = requestAnimationFrame(draw);

    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer?.observe(canvas);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [count]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
