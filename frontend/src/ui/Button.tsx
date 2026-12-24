import type { ComponentProps } from 'react'

const VARIANTS = {
  primary: 'border-accent bg-accent text-white hover:bg-accent-strong',
  secondary: 'border-line bg-surface hover:border-line-strong',
  danger: 'border-danger bg-danger text-white hover:bg-danger/90',
  quiet: 'border-transparent text-muted hover:bg-column hover:text-ink',
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS
}

export function Button({ variant = 'secondary', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded border px-3 font-medium whitespace-nowrap disabled:opacity-55 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
