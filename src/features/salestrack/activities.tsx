import { useState } from "react";
import {
  Phone,
  CalendarCheck,
  MessageCircle,
  HeartHandshake,
  UserSearch,
  Files,
  Plus,
  Minus,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSales } from "./store";
import { PageHeading, EmployeeSelect } from "./common";
import { activityLabels, DEMO_TODAY, displayDate, number } from "./model";
const icons = [Phone, CalendarCheck, MessageCircle, HeartHandshake, UserSearch, Files];
export function Activities() {
  const s = useSales();
  return <ActivityForm key={`${s.role}:${s.identity}`} />;
}
function ActivityForm() {
  const s = useSales();
  const [employee, setEmployee] = useState(s.role === "employee" ? s.identity : "e2");
  const [date, setDate] = useState(DEMO_TODAY);
  const load = (id: string, d: string) =>
    s.activities.find((a) => a.employeeId === id && a.date === d)?.counts.slice() ??
    activityLabels.map(() => 0);
  const [counts, setCounts] = useState(() => load(employee, date));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const change = (index: number, value: number) => {
    setCounts(counts.map((v, i) => (i === index ? value : v)));
    setMessage("");
  };
  const save = () => {
    setMessage("");
    setError("");
    if (counts.some((c) => !Number.isFinite(c) || c < 0 || !Number.isInteger(c))) {
      setError("Số lượng hoạt động phải là số nguyên không âm.");
      return;
    }
    if (!date || date > DEMO_TODAY) {
      setError("Ngày không hợp lệ hoặc nằm trong tương lai.");
      return;
    }
    if (!s.employees.find((e) => e.id === employee)?.active) {
      setError("Tài khoản đang tạm ngưng.");
      return;
    }
    s.setActivities([
      ...s.activities.filter((a) => !(a.employeeId === employee && a.date === date)),
      { employeeId: employee, date, counts: [...counts] },
    ]);
    setMessage(`Đã lưu hoạt động ngày ${displayDate(date)}.`);
  };
  return (
    <>
      <PageHeading
        title="Hoạt động bán hàng"
        subtitle="Ghi nhận nỗ lực tiếp cận và chăm sóc khách hàng mỗi ngày"
      >
        <Button onClick={save}>
          <Save />
          Lưu hoạt động
        </Button>
      </PageHeading>
      <div className="filterbar">
        <div className="flex gap-3 flex-wrap">
          <EmployeeSelect
            value={employee}
            activeOnly
            onChange={(id) => {
              setEmployee(id);
              setCounts(load(id, date));
              setMessage("");
              setError("");
            }}
          />
          <input
            type="date"
            aria-label="Ngày hoạt động"
            value={date}
            max={DEMO_TODAY}
            onChange={(e) => {
              setDate(e.target.value);
              setCounts(load(employee, e.target.value));
              setMessage("");
              setError("");
            }}
          />
        </div>
        <span className="text-xs text-muted-foreground">
          Tổng: {number(counts.reduce((a, b) => a + b, 0))} hoạt động
        </span>
      </div>
      {message && (
        <div role="status" className="notice">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="notice error">
          {error}
        </div>
      )}
      <div className="counter-grid">
        {activityLabels.map((label, i) => {
          const Icon = icons[i] ?? Phone;
          return (
            <section key={label} className="panel counter">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-medium">{label}</h2>
                <Icon size={19} className="text-primary shrink-0" />
              </div>
              <div className="counter-controls">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={`Giảm ${label}`}
                  title={`Giảm ${label}`}
                  disabled={(counts[i] ?? 0) <= 0}
                  onClick={() => change(i, Math.max(0, (counts[i] ?? 0) - 1))}
                >
                  <Minus />
                </Button>
                <input
                  aria-label={label}
                  type="number"
                  min={0}
                  step={1}
                  value={counts[i]}
                  onChange={(e) => change(i, Number(e.target.value))}
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={`Tăng ${label}`}
                  title={`Tăng ${label}`}
                  onClick={() => change(i, (counts[i] ?? 0) + 1)}
                >
                  <Plus />
                </Button>
              </div>
            </section>
          );
        })}
      </div>
      <section className="panel mt-6">
        <div className="panel-heading">
          <h2>Lịch sử hoạt động</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ngày</th>
                {activityLabels.map((l) => (
                  <th key={l}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.activities
                .filter((a) => a.employeeId === employee)
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((a) => (
                  <tr key={a.date}>
                    <td>{displayDate(a.date)}</td>
                    {a.counts.map((c, i) => (
                      <td key={i}>{c}</td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
