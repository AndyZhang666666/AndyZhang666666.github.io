import { useEffect, useState } from "react";
export function Field({
  label,
  value,
  onSave,
  area = false,
  type = "text",
  max = 1000,
  placeholder = "",
  min,
  maxNum,
}: {
  label: string;
  value: string | number;
  onSave: (s: string) => void;
  area?: boolean;
  type?: string;
  max?: number;
  placeholder?: string;
  min?: number;
  maxNum?: number;
}) {
  const [v, set] = useState(String(value));
  useEffect(() => set(String(value)), [value]);
  const props = {
    "aria-label": label,
    value: v,
    placeholder,
    maxLength: max,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(e.target.value),
    onBlur: () => {
      if (v !== String(value)) onSave(v);
    },
  };
  return (
    <label className="field">
      <span>{label}</span>
      {area ? (
        <textarea {...props} rows={3} />
      ) : (
        <input
          {...props}
          type={type}
          min={min}
          max={maxNum}
          step={type === "number" ? "any" : undefined}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      )}
    </label>
  );
}
export function Choice({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  items: [string, string][];
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {items.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Code({ n }: { n: number }) {
  return <span className={"code c" + n}>{String.fromCharCode(65 + n)}</span>;
}
export function Section({
  title,
  children,
  open = false,
}: {
  title: string;
  children: React.ReactNode;
  open?: boolean;
}) {
  return (
    <details className="fold" open={open || undefined}>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}
