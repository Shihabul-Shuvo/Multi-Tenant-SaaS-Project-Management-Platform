import { useId, type ComponentProps, type ReactNode } from 'react'

// 16px text on phones keeps iOS from zooming in when a field gets focus.
const CONTROL =
  'w-full rounded border border-line-strong/70 bg-surface px-2.5 text-base text-ink sm:text-sm ' +
  'placeholder:text-muted disabled:bg-canvas aria-invalid:border-danger'

interface FieldProps {
  label: string
  hint?: string
  errors?: string[]
}

export function TextField({ label, hint, errors, ...props }: FieldProps & ComponentProps<'input'>) {
  const id = useId()
  return (
    <FieldLayout id={id} label={label} hint={hint} errors={errors}>
      <input
        id={id}
        aria-invalid={Boolean(errors)}
        aria-describedby={`${id}-description`}
        className={`h-9 ${CONTROL}`}
        {...props}
      />
    </FieldLayout>
  )
}

export function TextAreaField({
  label,
  hint,
  errors,
  ...props
}: FieldProps & ComponentProps<'textarea'>) {
  const id = useId()
  return (
    <FieldLayout id={id} label={label} hint={hint} errors={errors}>
      <textarea
        id={id}
        rows={4}
        aria-invalid={Boolean(errors)}
        aria-describedby={`${id}-description`}
        className={`block py-2 ${CONTROL}`}
        {...props}
      />
    </FieldLayout>
  )
}

export function SelectField({
  label,
  hint,
  errors,
  ...props
}: FieldProps & ComponentProps<'select'>) {
  const id = useId()
  return (
    <FieldLayout id={id} label={label} hint={hint} errors={errors}>
      <select
        id={id}
        aria-invalid={Boolean(errors)}
        aria-describedby={`${id}-description`}
        className={`h-9 ${CONTROL}`}
        {...props}
      />
    </FieldLayout>
  )
}

function FieldLayout({
  id,
  label,
  hint,
  errors,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      {children}
      <div id={`${id}-description`} className="mt-1 text-xs empty:hidden">
        {errors ? (
          <p className="text-danger">{errors.join(' ')}</p>
        ) : (
          hint && <p className="text-muted">{hint}</p>
        )}
      </div>
    </div>
  )
}
