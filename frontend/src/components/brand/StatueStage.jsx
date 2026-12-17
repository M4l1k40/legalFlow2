import { useEffect, useRef } from 'react';
import GoldParticles from '../effects/GoldParticles';
import Icon from '../common/Icon';
import skyStatue from '../../assets/art/statue-sky.webp';

/**
 * Scène principale : la Dame Justice dorée dans une arche, avec rayons de lumière, poussière d'or,
 * halo pulsant, parallaxe à la souris et pastilles flottantes. `chips` : trois libellés [{icon, label}].
 */
export default function StatueStage({ chips = [], className = '' }) {
  const stageRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const onMove = (event) => {
      const box = stage.getBoundingClientRect();
      stage.style.setProperty('--mx', (((event.clientX - box.left) / box.width) - 0.5).toFixed(3));
      stage.style.setProperty('--my', (((event.clientY - box.top) / box.height) - 0.5).toFixed(3));
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const positions = ['-start-6 top-[14%]', '-end-4 top-[46%] [animation-delay:-2s]', 'start-2 bottom-[10%] [animation-delay:-4s]'];

  return (
    <div ref={stageRef} className={`statue-stage ${className}`}>
      <div className="statue-halo" />
      <div className="statue-frame">
        <img className="statue-photo" src={skyStatue} alt="Statue dorée de la Justice, balance et épée, sous un ciel lumineux" loading="eager" decoding="async" />
        <div className="light-rays" />
        <GoldParticles />
      </div>
      {chips.slice(0, 3).map((chip, index) => (
        <span key={chip.label} className={`float-chip ${positions[index]}`}>
          <Icon name={chip.icon} className="h-4 w-4 text-brand-300" />
          {chip.label}
        </span>
      ))}
    </div>
  );
}
