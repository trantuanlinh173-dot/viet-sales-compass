import type { ReactNode } from "react";
import { useSales } from "./store";
import type { Employee } from "./model";
export function Avatar({ employee }: { employee: Employee }) {
  return <span className={`avatar avatar-${employee.color}`}>{employee.initials}</span>;
}
export function Progress({ value, tone = "" }: { value: number; tone?: string }) {
  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`progress-fill ${tone}`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}
export function PageHeading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div className="min-w-0">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="heading-actions shrink-0">{children}</div>
    </div>
  );
}
export function EmployeeSelect({
  value,
  onChange,
  all = false,
  activeOnly = false,
}: {
  value: string;
  onChange: (value: string) => void;
  all?: boolean;
  activeOnly?: boolean;
}) {
  const s = useSales();
  return (
    <select
      aria-label="Nhân viên"
      value={s.role === "employee" ? s.identity : value}
      onChange={(e) => onChange(e.target.value)}
      disabled={s.role === "employee"}
    >
      {all && s.role === "manager" && <option value="all">Tất cả nhân viên</option>}
      {s.employees
        .filter((e) => (!activeOnly || e.active) && (s.role === "manager" || e.id === s.identity))
        .map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
    </select>
  );
}
export function MonthSelect() {
  const s = useSales();
  return (
    <select aria-label="Tháng báo cáo" value={s.month} onChange={(e) => s.setMonth(e.target.value)}>
      {["10", "11", "12"].map((m) => (
        <option key={m} value={`2026-${m}`}>
          Tháng {m}, 2026
        </option>
      ))}
    </select>
  );
}
export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} | SalesTrack` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | SalesTrack` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
