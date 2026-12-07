export function Field({
  label,
  name,
  type = "text",
  error,
  defaultValue,
  autoComplete,
  required,
  placeholder,
  hint,
  className = "",
}: {
  label: string;
  name: string;
  type?: string;
  error?: string;
  defaultValue?: string | number | null;
  autoComplete?: string;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  className?: string;
}) {
  const id = `f-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue ?? undefined}
        autoComplete={autoComplete}
        required={required}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className="input"
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-white/40">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormMessage({ state }: { state: { ok?: boolean; message?: string; errors?: Record<string, string> } }) {
  if (state.errors?.form)
    return (
      <p className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">
        {state.errors.form}
      </p>
    );
  if (state.ok && state.message)
    return (
      <p className="border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300" role="status">
        {state.message}
      </p>
    );
  return null;
}
