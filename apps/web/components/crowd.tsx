import { cn } from '@sevapremi/ui';

const TONES = [
  'fill-saffron-300',
  'fill-brand-300',
  'fill-sevapremi-khadi',
  'fill-sevapremi-saffronRule',
  'fill-brand-500',
];

const STEP = 44;
const RISE = 30;

/**
 * People gathering, drawn from a list of how many stand in each column. Every figure is the
 * same size at any scale, so a longer list reads as more people.
 */
export function Crowd({
  counts,
  width = counts.length * STEP + 24,
  height = Math.max(...counts) * RISE + 40,
  className,
  figureClassName = 'stroke-sevapremi-indigoDeep',
}: {
  counts: readonly number[];
  width?: number;
  height?: number;
  className?: string;
  /** Outline colour: match the background so overlapping figures separate. */
  figureClassName?: string;
}) {
  const left = (width - (counts.length - 1) * STEP) / 2;
  const figures = counts
    .flatMap((count, column) =>
      Array.from({ length: count }, (_, row) => ({
        key: `${column}-${row}`,
        x: left + column * STEP + (row % 2 ? STEP / 2 : 0) - (row % 2 && column ? STEP : 0),
        y: height - 4 - row * RISE,
        tone: TONES[(column * 2 + row * 3) % TONES.length],
      })),
    )
    // Back rows first, so the front row overlaps them.
    .sort((a, b) => a.y - b.y);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn('block h-auto max-w-full', className)}
      aria-hidden="true"
      focusable="false"
    >
      {figures.map((f) => (
        <g
          key={f.key}
          transform={`translate(${f.x} ${f.y})`}
          className={cn(f.tone, figureClassName)}
        >
          <path d="M-15 0v-9a15 15 0 0 1 30 0v9z" strokeWidth="2.5" />
          <circle cy="-31" r="9" strokeWidth="2.5" />
        </g>
      ))}
    </svg>
  );
}
