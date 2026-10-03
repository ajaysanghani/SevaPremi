import { forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './lib/cn';

/**
 * Button variants. Pill radius, 44px tap-target floor, token-driven focus ring.
 *
 * `variant` controls fill style; `tone` controls colour. The two compose via
 * CVA `compoundVariants` so e.g. (outline × terracotta) and (solid × saffron)
 * each resolve to the right classes.
 *
 * Links: do NOT wrap a router <Link> in <Button>. Instead apply
 * `buttonVariants({ variant, tone })` to the <Link>'s className — that keeps
 * the router (and any Slot dependency) out of @sevapremi/ui.
 */
export const buttonVariants = cva(
  [
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full',
    'text-sm font-semibold transition-colors',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    'disabled:pointer-events-none disabled:opacity-60',
  ],
  {
    variants: {
      variant: {
        solid: 'text-white shadow-sm',
        outline: 'bg-surface-raised shadow-sm ring-1',
        ghost: 'bg-transparent',
        link: 'min-h-0 gap-1 px-0 underline-offset-4 hover:underline',
      },
      tone: {
        primary: '',
        terracotta: '',
        saffron: '',
        indigo: '',
        success: '',
        danger: '',
      },
      size: {
        sm: 'px-4 py-2 text-sm',
        md: 'px-6 py-2.5 text-sm',
        lg: 'px-7 py-3 text-base',
      },
    },
    compoundVariants: [
      // ── solid ──────────────────────────────────────────────────────
      { variant: 'solid', tone: 'primary', class: 'bg-brand-700 hover:bg-brand-800' },
      { variant: 'solid', tone: 'terracotta', class: 'bg-terracotta-700 hover:bg-terracotta-800' },
      { variant: 'solid', tone: 'saffron', class: 'bg-saffron-700 hover:bg-saffron-800' },
      { variant: 'solid', tone: 'indigo', class: 'bg-sevapremi-indigoDeep hover:bg-indigo-800' },
      { variant: 'solid', tone: 'success', class: 'bg-success hover:brightness-90' },
      { variant: 'solid', tone: 'danger', class: 'bg-danger hover:bg-red-700' },
      // ── outline ────────────────────────────────────────────────────
      {
        variant: 'outline',
        tone: 'primary',
        class: 'text-brand-800 ring-brand-600/40 hover:bg-brand-50',
      },
      {
        variant: 'outline',
        tone: 'terracotta',
        class: 'text-terracotta-700 ring-sevapremi-terracotta/40 hover:bg-sevapremi-terracotta/5',
      },
      {
        variant: 'outline',
        tone: 'saffron',
        class: 'text-saffron-800 ring-saffron-600/40 hover:bg-saffron-50',
      },
      {
        variant: 'outline',
        tone: 'indigo',
        class:
          'text-sevapremi-indigoDeep ring-sevapremi-indigoDeep/30 hover:bg-sevapremi-indigoDeep/5',
      },
      {
        variant: 'outline',
        tone: 'success',
        class: 'text-success ring-success/40 hover:bg-success/10',
      },
      {
        variant: 'outline',
        tone: 'danger',
        class: 'text-red-700 ring-red-600/40 hover:bg-red-50',
      },
      // ── ghost ──────────────────────────────────────────────────────
      { variant: 'ghost', tone: 'primary', class: 'text-brand-700 hover:bg-brand-50' },
      {
        variant: 'ghost',
        tone: 'terracotta',
        class: 'text-terracotta-700 hover:bg-sevapremi-terracotta/5',
      },
      { variant: 'ghost', tone: 'saffron', class: 'text-saffron-800 hover:bg-saffron-50' },
      {
        variant: 'ghost',
        tone: 'indigo',
        class: 'text-sevapremi-indigoDeep hover:bg-sevapremi-indigoDeep/5',
      },
      { variant: 'ghost', tone: 'success', class: 'text-success hover:bg-success/10' },
      { variant: 'ghost', tone: 'danger', class: 'text-red-700 hover:bg-red-50' },
      // ── link ───────────────────────────────────────────────────────
      { variant: 'link', tone: 'primary', class: 'text-brand-700' },
      { variant: 'link', tone: 'terracotta', class: 'text-terracotta-700' },
      { variant: 'link', tone: 'saffron', class: 'text-saffron-800' },
      { variant: 'link', tone: 'indigo', class: 'text-sevapremi-indigoDeep' },
      { variant: 'link', tone: 'success', class: 'text-success' },
      { variant: 'link', tone: 'danger', class: 'text-red-700' },
    ],
    defaultVariants: { variant: 'solid', tone: 'primary', size: 'md' },
  },
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & ButtonVariantProps;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, tone, size, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, tone, size }), className)}
      {...props}
    />
  );
});
