export function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-sm text-red">
      {errors[0]}
    </p>
  );
}

export function FormMessage({ ok, message }: { ok: boolean; message?: string }) {
  if (!message) return null;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={ok ? "rounded-xl border border-sea/40 bg-sea/10 p-3 text-sm" : "rounded-xl border border-red/40 bg-red/10 p-3 text-sm"}
    >
      {message}
    </p>
  );
}
