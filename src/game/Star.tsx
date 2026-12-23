import { HILLS, isDone } from "./hills";
import type { Progress } from "./types";

/**
 * The seven-pointed star from Jordan's flag, one point per hill. A point takes
 * its hill's colour once that hill is lit.
 */
export function Star({
  progress,
  label,
  className,
}: {
  progress: Progress;
  label?: string;
  className?: string;
}) {
  const at = (r: number, a: number) =>
    `${(50 + Math.sin(a) * r).toFixed(2)},${(50 - Math.cos(a) * r).toFixed(2)}`;
  const step = (Math.PI * 2) / 7;
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {HILLS.map((hill, i) => {
        const a = i * step;
        const lit = isDone(hill, progress);
        const part = Math.min(1, progress.counts[hill.kind] / hill.target);
        const points = `50,50 ${at(22, a - step / 2)} ${at(48, a)} ${at(22, a + step / 2)}`;
        return (
          <g key={hill.id}>
            <polygon points={points} fill="#f6efdf" fillOpacity={lit ? 1 : 0.2} />
            <polygon
              points={points}
              fill={lit ? "#ffc65c" : "#ffffff"}
              fillOpacity={lit ? 1 : 0.55}
              style={{
                transform: `scale(${lit ? 1 : part})`,
                transformOrigin: "50px 50px",
                transition: "transform .5s, fill .5s",
              }}
            />
          </g>
        );
      })}
    </svg>
  );
}
