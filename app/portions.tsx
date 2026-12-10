import { kg } from '../lib/donations';

export default function Portions({ committed, target }: { committed: number; target: number }) {
  const capped = Math.min(committed, target);
  const filled = Math.floor(capped / target * 10);
  return (
    <div className="portion-strip" role="meter" aria-label="Aportes comprometidos"
      aria-valuemin={0} aria-valuemax={target} aria-valuenow={capped}
      aria-valuetext={`${kg(committed)} de ${kg(target)}`}>
      {Array.from({ length: 10 }, (_, index) => (
        <span key={index} aria-hidden="true" className={index < filled ? 'filled' : undefined}
          style={{ animationDelay: `${index * 24}ms` }} />
      ))}
    </div>
  );
}
