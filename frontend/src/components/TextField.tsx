import type { InputHTMLAttributes, ReactNode, Ref } from 'react'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
  error?: string
  action?: ReactNode
  ref?: Ref<HTMLInputElement>
}

export default function TextField({ id, label, error, action, ...inputProps }: TextFieldProps) {
  const errorId = `${id}-error`
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <input
          {...inputProps}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-md border bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:ring-2 disabled:bg-slate-100 read-only:bg-slate-100 ${action ? 'pr-24' : ''} ${error ? 'border-red-600 focus:ring-red-200' : 'border-slate-300 focus:border-sky-700 focus:ring-sky-200'}`}
        />
        {action && <div className="absolute inset-y-0 right-1 flex items-center">{action}</div>}
      </div>
      {error && <p id={errorId} className="mt-1.5 text-sm text-red-700">{error}</p>}
    </div>
  )
}
