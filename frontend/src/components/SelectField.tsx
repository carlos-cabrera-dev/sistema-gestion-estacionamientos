import type { SelectHTMLAttributes } from 'react'
import { control } from './ui'

type Props = SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string; error?: string }

export default function SelectField({ id, label, error, children, ...props }: Props) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <select {...props} id={id} aria-invalid={Boolean(error)} className={control}>{children}</select>
      {error && <p className="mt-1.5 text-sm text-red-700">{error}</p>}
    </div>
  )
}
