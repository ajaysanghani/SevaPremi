import { forwardRef, type ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './lib/cn';

/**
 * Surface card used by the homepage carousels and hub grids. `interactive`
 * adds the lift-on-hover affordance (motion-safe). Layout of the card's
 * contents stays with the caller — this only owns the shell.
 */
export const cardVariants = cva(
  'flex h-full rounded-2xl bg-surface-raised shadow-sm ring-1 ring-black/5',
  {
    variants: {
      interactive: {
        true: 'transition hover:-translate-y-1 hover:shadow-md motion-safe:duration-200',
        false: '',
      },
    },
    defaultVariants: { interactive: true },
  },
);

export type CardProps = React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof cardVariants>;

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, interactive, ...props },
  ref,
) {
  return <div ref={ref} className={cn(cardVariants({ interactive }), className)} {...props} />;
});

/**
 * Optional media slot for Card — fixed 16:10 ratio, rounded-t-2xl clip.
 * Accepts next/image children, a DateTile, or any block-level element.
 * No gradient fallback: if absent the card simply has no media block.
 */
export function CardMedia({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('aspect-[16/10] overflow-hidden rounded-t-2xl', className)}>{children}</div>
  );
}
