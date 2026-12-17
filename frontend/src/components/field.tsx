import type { InputHTMLAttributes } from "react";
export function Field({
  label,
  name,
  type = "text",
  ...props
}: { label: string; name: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label>
      {label}
      <input name={name} type={type} required {...props} />
    </label>
  );
}
