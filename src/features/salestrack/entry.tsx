import { useState } from "react";
import { Save, RotateCcw, SquarePen, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSales } from "./store";
import { PageHeading, EmployeeSelect } from "./common";
import {
  metrics,
  zeroValues,
  validateValues,
  addReport,
  DEMO_TODAY,
  displayDate,
  number,
  type Values,
} from "./model";
export function SalesEntry() {
  const s = useSales();
  return <EntryForm key={`${s.role}:${s.identity}`} />;
}
function EntryForm() {
  const s = useSales();
  const [employee, setEmployee] = useState(s.role === "employee" ? s.identity : "e2");
  const [date, setDate] = useState(DEMO_TODAY);
  const [values, setValues] = useState<Values>(zeroValues);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const existing = s.reports.find((r) => r.employeeId === employee && r.date === date);
  const active = s.employees.find((e) => e.id === employee)?.active;
  const reset = () => {
    setValues(zeroValues());
    setEditing(false);
    setMessage("");
    setError("");
  };
  const save = () => {
    setError("");
    setMessage("");
    const invalid = validateValues(values);
    if (invalid) {
      setError(invalid);
      return;
    }
    if (!date || date > DEMO_TODAY) {
      setError("Chọn ngày hợp lệ, không sau ngày 24/11/2026.");
      return;
    }
    if (!active) {
      setError("Tài khoản này đang tạm ngưng.");
      return;
    }
    try {
      if (editing && existing)
        s.setReports(
          s.reports.map((r) =>
            r.employeeId === employee && r.date === date
              ? { employeeId: employee, date, values: { ...values } }
              : r,
          ),
        );
      else
        s.setReports(addReport(s.reports, { employeeId: employee, date, values: { ...values } }));
      setMessage(
        `Đã ${editing ? "cập nhật" : "lưu"} báo cáo ngày ${displayDate(date)}. Kết quả đã được cập nhật vào KPI và báo cáo.`,
      );
      setEditing(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể lưu báo cáo.");
    }
  };
  return (
    <>
      <PageHeading
        title="Nhập liệu kinh doanh"
        subtitle="Kết quả bán hàng hằng ngày · Đơn vị tiền tệ: triệu đồng"
      />
      <div className="filterbar">
        <div className="flex flex-wrap gap-3">
          <EmployeeSelect
            value={employee}
            onChange={(v) => {
              setEmployee(v);
              reset();
            }}
            activeOnly
          />
          <input
            aria-label="Ngày báo cáo"
            type="date"
            value={date}
            max={DEMO_TODAY}
            onChange={(e) => {
              setDate(e.target.value);
              reset();
            }}
          />
        </div>
        <span className="text-xs text-muted-foreground">{displayDate(date)}</span>
      </div>
      {existing && !editing && (
        <div className="notice flex flex-wrap justify-between gap-3 items-center">
          <span>Đã có báo cáo cho nhân viên trong ngày này. Không thể tạo trùng.</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setValues({ ...existing.values });
              setEditing(true);
              setError("");
            }}
          >
            <SquarePen />
            Chỉnh sửa báo cáo
          </Button>
        </div>
      )}
      {error && (
        <div role="alert" className="notice error">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="notice">
          {message}
        </div>
      )}
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="panel-heading">
          <h2>{editing ? "Chỉnh sửa kết quả" : "Kết quả kinh doanh trong ngày"}</h2>
          <span className="text-xs text-muted-foreground">7 chỉ tiêu</span>
        </div>
        <div className="form-section form-grid">
          {metrics.map((m) => (
            <div key={m.key}>
              <label htmlFor={m.key}>{m.label}</label>
              <div className="input-unit">
                <input
                  id={m.key}
                  type="number"
                  step={m.count ? 1 : 0.1}
                  min={m.negative ? undefined : 0}
                  value={values[m.key]}
                  required
                  onChange={(e) =>
                    setValues({
                      ...values,
                      [m.key]: e.target.value === "" ? NaN : Number(e.target.value),
                    })
                  }
                />
                <span>{m.unit}</span>
              </div>
              {m.negative && (
                <p className="text-[10px] text-muted-foreground mt-2">
                  Có thể nhập số âm khi dư nợ hoặc huy động giảm.
                </p>
              )}
            </div>
          ))}
        </div>
        <div className="form-actions">
          <span className="text-[10px] text-muted-foreground flex gap-2 items-center">
            <Check size={14} />
            Không thu thập thông tin khách hàng
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={reset}
              title="Đặt lại"
              aria-label="Đặt lại"
            >
              <RotateCcw />
            </Button>
            <Button type="submit">
              <Save />
              {editing ? "Lưu thay đổi" : "Lưu báo cáo"}
            </Button>
          </div>
        </div>
      </form>
      <section className="panel mt-6">
        <div className="panel-heading">
          <h2>Các báo cáo gần đây</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Dư nợ</th>
                <th>Huy động</th>
                <th>Khách hàng mới</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {s.reports
                .filter((r) => r.employeeId === employee)
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 5)
                .map((r) => (
                  <tr key={r.date}>
                    <td>{displayDate(r.date)}</td>
                    <td>{number(r.values.loan)}</td>
                    <td>{number(r.values.deposit)}</td>
                    <td>{r.values.customers}</td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDate(r.date);
                          setValues({ ...r.values });
                          setEditing(true);
                          setMessage("");
                          setError("");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      >
                        Chỉnh sửa
                        <SquarePen />
                      </Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
