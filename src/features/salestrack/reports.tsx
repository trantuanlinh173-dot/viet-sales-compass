import { useState } from "react";
import { Download, FileSpreadsheet, CalendarDays, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeading, EmployeeSelect, MonthSelect } from "./common";
import { useSales } from "./store";
import {
  metrics,
  number,
  displayDate,
  filterReports,
  total,
  DEMO_TODAY,
  type Metric,
} from "./model";
import { exportReports } from "./export";
export function ReportsView() {
  const s = useSales();
  const [period, setPeriod] = useState("month");
  const [employee, setEmployee] = useState("all");
  const [metric, setMetric] = useState<Metric | "all">("all");
  const [start, setStart] = useState("2026-11-01");
  const [end, setEnd] = useState(DEMO_TODAY);
  const [day, setDay] = useState(DEMO_TODAY);
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  let from = start,
    to = end;
  if (period === "month") {
    from = s.month + "-01";
    to = s.month + "-" + (s.month === "2026-10" || s.month === "2026-12" ? "31" : "30");
  }
  if (period === "day") {
    from = day;
    to = day;
  }
  if (period === "week") {
    const d = new Date(day + "T12:00:00Z");
    const offset = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - offset);
    from = d.toISOString().slice(0, 10);
    d.setUTCDate(d.getUTCDate() + 6);
    to = d.toISOString().slice(0, 10);
  }
  const invalid = !from || !to || from > to;
  const scope = s.role === "employee" ? s.identity : employee;
  const rows = invalid
    ? []
    : filterReports(s.reports, from, to, scope).sort(
        (a, b) => b.date.localeCompare(a.date) || a.employeeId.localeCompare(b.employeeId),
      );
  const actual = total(rows);
  const selected = metrics.filter((m) => metric === "all" || m.key === metric);
  const download = async (format: "xlsx" | "csv") => {
    setMessage("");
    setExporting(true);
    try {
      await exportReports(rows, s.employees, format, metric);
      setMessage(`Đã xuất ${rows.length} báo cáo dạng ${format === "xlsx" ? "Excel" : "CSV"}.`);
    } catch {
      setMessage("Không thể xuất báo cáo. Vui lòng thử lại.");
    } finally {
      setExporting(false);
    }
  };
  return (
    <>
      <PageHeading
        title="Báo cáo kinh doanh"
        subtitle="Tổng hợp kết quả theo nhân viên, chỉ tiêu và khoảng thời gian"
      >
        <Button
          variant="outline"
          disabled={invalid || !rows.length || exporting}
          onClick={() => download("csv")}
        >
          <Download />
          <span className="export-label">CSV</span>
        </Button>
        <Button disabled={invalid || !rows.length || exporting} onClick={() => download("xlsx")}>
          <FileSpreadsheet />
          <span className="export-label">Xuất Excel</span>
        </Button>
      </PageHeading>
      <section className="border-b pb-6 mb-6">
        <div className="flex items-center gap-2 mb-4 text-xs font-medium">
          <Filter size={15} />
          Bộ lọc báo cáo
        </div>
        <div className="flex flex-wrap gap-4 filter-fields">
          <div>
            <label>Kỳ báo cáo</label>
            <select
              aria-label="Kỳ báo cáo"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="day">Theo ngày</option>
              <option value="week">Theo tuần</option>
              <option value="month">Theo tháng</option>
              <option value="custom">Khoảng tùy chọn</option>
            </select>
          </div>
          <div>
            <label>Nhân viên</label>
            <EmployeeSelect value={employee} onChange={setEmployee} all />
          </div>
          <div>
            <label>Chỉ tiêu</label>
            <select
              aria-label="Chỉ tiêu báo cáo"
              value={metric}
              onChange={(e) => setMetric(e.target.value as Metric | "all")}
            >
              <option value="all">Tất cả chỉ tiêu</option>
              {metrics.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          {period === "month" ? (
            <div>
              <label>Tháng</label>
              <MonthSelect />
            </div>
          ) : period === "custom" ? (
            <>
              <div>
                <label>Từ ngày</label>
                <input
                  type="date"
                  aria-label="Từ ngày"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </div>
              <div>
                <label>Đến ngày</label>
                <input
                  type="date"
                  aria-label="Đến ngày"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </div>
            </>
          ) : (
            <div>
              <label>{period === "week" ? "Ngày trong tuần" : "Ngày"}</label>
              <input
                type="date"
                aria-label="Ngày lọc báo cáo"
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </div>
          )}
        </div>
      </section>
      {invalid && (
        <div className="notice error" role="alert">
          Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.
        </div>
      )}
      {message && (
        <div role="status" className="notice">
          {message}
        </div>
      )}
      <div className="stat-grid">
        {(metric === "all"
          ? metrics.filter((m) => ["loan", "deposit", "customers", "fees"].includes(m.key))
          : selected
        ).map((m) => (
          <section className="panel stat-card" key={m.key}>
            <div className="stat-top">{m.label}</div>
            <div className="stat-value">
              {number(actual[m.key], 1)}
              <small>{m.unit}</small>
            </div>
            <p className="text-[10px] text-muted-foreground">Tổng kết quả trong kỳ</p>
          </section>
        ))}
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Chi tiết kết quả kinh doanh</h2>
            <p className="panel-subtitle">
              {displayDate(from)} – {displayDate(to)} · {rows.length} báo cáo
            </p>
          </div>
          <CalendarDays size={18} className="text-muted-foreground" />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Nhân viên</th>
                {selected.map((m) => (
                  <th key={m.key}>
                    {m.label}
                    <div className="text-[9px] mt-1">{m.unit}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={2 + selected.length}
                    className="text-center py-12 text-muted-foreground"
                  >
                    Không có báo cáo trong khoảng thời gian đã chọn.
                  </td>
                </tr>
              ) : (
                <>
                  <tr className="bg-accent">
                    <td colSpan={2} className="font-semibold">
                      Tổng trong kỳ
                    </td>
                    {selected.map((m) => (
                      <td className="font-semibold" key={m.key}>
                        {number(actual[m.key], 1)}
                      </td>
                    ))}
                  </tr>
                  {rows.map((r) => (
                    <tr key={r.employeeId + r.date}>
                      <td>{displayDate(r.date)}</td>
                      <td>{s.employees.find((e) => e.id === r.employeeId)?.name}</td>
                      {selected.map((m) => (
                        <td key={m.key} className={r.values[m.key] < 0 ? "text-destructive" : ""}>
                          {number(r.values[m.key], 1)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          Dữ liệu minh họa · Chỉ bao gồm kết quả thực hiện, không bao gồm cơ hội dự kiến.
        </div>
      </section>
    </>
  );
}
