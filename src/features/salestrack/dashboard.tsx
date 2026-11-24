import { Link } from "@tanstack/react-router";
import {
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
} from "recharts";
import {
  Plus,
  Download,
  Landmark,
  Wallet,
  Users,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  CircleCheck,
  Clock3,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSales } from "./store";
import { PageHeading, EmployeeSelect, MonthSelect, Progress, Avatar } from "./common";
import {
  metrics,
  total,
  zeroValues,
  achievement,
  targetKey,
  number,
  filterReports,
  DEMO_TODAY,
  type Values,
} from "./model";
import { exportReports } from "./export";
export function Dashboard() {
  const s = useSales();
  const scope = s.role === "employee" ? s.identity : s.employeeFilter;
  const employees = s.employees.filter((e) => scope === "all" || e.id === scope);
  const rows = filterReports(s.reports, s.month + "-01", s.month + "-31", scope);
  const actual = total(rows);
  const targets = employees.reduce((v, e) => {
    const t = s.targets[targetKey(e.id, s.month)] ?? zeroValues();
    metrics.forEach((m) => {
      v[m.key] += t[m.key];
    });
    return v;
  }, zeroValues());
  const score = achievement(actual, targets, s.weights);
  const previousMonth =
    s.month === "2026-11" ? "2026-10" : s.month === "2026-12" ? "2026-11" : "2026-09";
  const previous = total(
    filterReports(s.reports, previousMonth + "-01", previousMonth + "-24", scope),
  );
  const cards = [
    {
      label: "Tăng trưởng dư nợ",
      key: "loan" as const,
      icon: Landmark,
      tone: "",
      value: actual.loan,
      target: targets.loan,
      unit: "triệu",
    },
    {
      label: "Tăng trưởng huy động",
      key: "deposit" as const,
      icon: Wallet,
      tone: "blue",
      value: actual.deposit,
      target: targets.deposit,
      unit: "triệu",
    },
    {
      label: "Khách hàng mới",
      key: "customers" as const,
      icon: Users,
      tone: "violet",
      value: actual.customers,
      target: targets.customers,
      unit: "khách hàng",
    },
    {
      label: "Hoàn thành KPI",
      key: "loan" as const,
      icon: Target,
      tone: "amber",
      value: score,
      target: 100,
      unit: "",
      kpi: true,
    },
  ];
  const chart = Array.from({ length: 30 }, (_, i) => {
    const day = i + 1;
    const d = `${s.month}-${String(day).padStart(2, "0")}`;
    return {
      day: String(day).padStart(2, "0"),
      actual:
        s.month === "2026-12" || (s.month === "2026-11" && day > 24)
          ? null
          : total(rows.filter((r) => r.date <= d)).loan,
      target: Math.round((targets.loan / 30) * day),
    };
  });
  const ranking = employees
    .map((e) => {
      const values = total(rows.filter((r) => r.employeeId === e.id));
      return {
        employee: e,
        values,
        score: achievement(values, s.targets[targetKey(e.id, s.month)] ?? zeroValues(), s.weights),
      };
    })
    .sort((a, b) => b.score - a.score);
  const submitted = employees.filter((e) =>
    s.reports.some((r) => r.employeeId === e.id && r.date === DEMO_TODAY),
  );
  const remaining = employees.length - submitted.length;
  return (
    <>
      <PageHeading
        title={s.role === "manager" ? "Tổng quan kinh doanh" : "Kết quả kinh doanh của tôi"}
        subtitle="Mỗi nỗ lực hôm nay, một bước gần hơn đến mục tiêu."
      >
        <Button
          variant="outline"
          onClick={() => exportReports(rows, s.employees, "xlsx")}
          title="Xuất báo cáo Excel"
        >
          <Download />
          <span className="export-label">Xuất báo cáo</span>
        </Button>
        <Button asChild>
          <Link to="/nhap-lieu">
            <Plus />
            <span className="export-label">Nhập liệu</span>
          </Link>
        </Button>
      </PageHeading>
      <div className="filterbar">
        <div className="flex items-center gap-2">
          <MonthSelect />
          <EmployeeSelect value={s.employeeFilter} onChange={s.setEmployeeFilter} all />
        </div>
        <span className="text-[10px] text-muted-foreground flex gap-1.5 items-center">
          <span className="size-1.5 rounded-full bg-primary" />
          Cập nhật đến 24/11/2026
        </span>
      </div>
      <div className="stat-grid">
        {cards.map((c) => {
          const pct = (c.value / (c.target || 1)) * 100;
          const prev = previous[c.key];
          const delta = prev ? ((c.value - prev) / prev) * 100 : 0;
          return (
            <section className="panel stat-card" key={c.label}>
              <div className="stat-top">
                <span>{c.label}</span>
                <span className={`stat-icon ${c.tone}`}>
                  <c.icon size={18} />
                </span>
              </div>
              <div className="stat-value">
                {number(c.value, c.kpi ? 1 : 0)}
                {c.kpi ? "%" : <small>{c.unit}</small>}
              </div>
              <Progress value={pct} tone={c.tone} />
              <div className="stat-bottom">
                <span>{c.kpi ? "Mục tiêu tháng: 100%" : `Mục tiêu: ${number(c.target)}`}</span>
                <strong className={pct >= 100 ? "text-primary" : "text-foreground"}>
                  {number(pct, 1)}%
                </strong>
              </div>
              <div className="flex items-center gap-1 mt-3 text-[10px] text-muted-foreground">
                {c.kpi ? (
                  <>
                    <Clock3 size={12} />
                    <span>Còn 6 ngày trong tháng 11</span>
                  </>
                ) : prev ? (
                  <>
                    <span
                      className={`flex items-center ${delta >= 0 ? "text-primary" : "text-destructive"}`}
                    >
                      {delta >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{" "}
                      {number(Math.abs(delta), 1)}%
                    </span>
                    <span>so với cùng kỳ tháng trước</span>
                  </>
                ) : (
                  <span>Chưa có dữ liệu kỳ trước</span>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Xu hướng tăng trưởng dư nợ</h2>
              <p className="panel-subtitle">Lũy kế trong tháng · Triệu đồng</p>
            </div>
            <div className="legend">
              <span>
                <i />
                Thực hiện
              </span>
              <span>
                <i className="plan" />
                Mục tiêu
              </span>
            </div>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chart} margin={{ top: 12, right: 16, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="loanFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.015} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 4" />
                <XAxis
                  dataKey="day"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  interval={4}
                  dy={8}
                />
                <YAxis
                  tickFormatter={(v) => number(v)}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={54}
                />
                <Tooltip
                  formatter={(v, name) => [
                    number(Number(v)) + " triệu",
                    name === "actual" ? "Thực hiện" : "Mục tiêu",
                  ]}
                  labelFormatter={(v) => `Ngày ${v}/${s.month.slice(5)}/2026`}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  fill="url(#loanFill)"
                  isAnimationActive={false}
                />
                <Line
                  type="linear"
                  dataKey="target"
                  stroke="var(--chart-blue)"
                  strokeWidth={1.7}
                  strokeDasharray="5 5"
                  dot={false}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-foot">
            <TrendingUp size={14} className="text-primary" />
            <span>
              Đã thực hiện{" "}
              <strong className="text-foreground">
                {number((actual.loan / (targets.loan || 1)) * 100, 1)}%
              </strong>{" "}
              chỉ tiêu dư nợ tháng {s.month.slice(5)}.
            </span>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Tiến độ các chỉ tiêu</h2>
              <p className="panel-subtitle">Thực hiện so với mục tiêu tháng</p>
            </div>
            <Target size={17} className="text-muted-foreground" />
          </div>
          <div className="metric-list">
            {metrics
              .filter((m) => m.key !== "loan" && m.key !== "deposit")
              .map((m, i) => {
                const pct = (actual[m.key] / (targets[m.key] || 1)) * 100;
                return (
                  <div className="metric-row" key={m.key}>
                    <div className="metric-row-title">
                      <span>{m.label}</span>
                      <strong className={pct >= 100 ? "text-primary" : ""}>
                        {number(pct, 1)}%
                      </strong>
                    </div>
                    <Progress value={pct} tone={["", "blue", "violet", "amber", ""][i] ?? ""} />
                    <p className="metric-row-foot">
                      {number(actual[m.key], 1)} / {number(targets[m.key])} {m.unit}
                    </p>
                  </div>
                );
              })}
          </div>
        </section>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>{s.role === "manager" ? "Bảng xếp hạng nhân viên" : "Chỉ tiêu cá nhân"}</h2>
              <p className="panel-subtitle">Xếp hạng theo tỷ lệ hoàn thành KPI có trọng số</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/kpi">
                Chi tiết
                <ChevronRight />
              </Link>
            </Button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Hạng</th>
                  <th>Nhân viên</th>
                  <th>
                    Dư nợ <span className="font-normal">(triệu)</span>
                  </th>
                  <th>KPI</th>
                  <th>Đánh giá</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((r, i) => (
                  <tr key={r.employee.id}>
                    <td>
                      <span className={`rank ${i === 0 ? "first" : ""}`}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </td>
                    <td>
                      <div className="employee-cell">
                        <Avatar employee={r.employee} />
                        <div>
                          <strong>{r.employee.name}</strong>
                          <small>
                            {r.employee.role === "manager"
                              ? "Quản lý nhóm"
                              : "Chuyên viên kinh doanh"}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td className="text-xs font-medium">{number(r.values.loan)}</td>
                    <td>
                      <div className="w-20">
                        <strong className="text-[11px]">{number(r.score, 1)}%</strong>
                        <div className="mt-1.5">
                          <Progress value={r.score} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`status ${r.score < 100 ? "pending" : ""}`}>
                        {r.score >= 100 ? "Đạt mục tiêu" : "Đang thực hiện"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-footer">
            {ranking.length} nhân viên · Không bao gồm giá trị cơ hội kinh doanh
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Báo cáo hôm nay</h2>
              <p className="panel-subtitle">Thứ Ba, 24/11/2026</p>
            </div>
            <span className="status">
              {submitted.length}/{employees.length} đã gửi
            </span>
          </div>
          <div className="reporting-list">
            {employees.map((e) => {
              const done = submitted.some((x) => x.id === e.id);
              return (
                <div key={e.id} className="reporting-item">
                  <div className="employee-cell">
                    <Avatar employee={e} />
                    <strong>{e.name}</strong>
                  </div>
                  {done ? (
                    <CircleCheck size={17} className="text-primary" aria-label="Đã báo cáo" />
                  ) : (
                    <span className="status pending">
                      <Clock3 size={11} />
                      Chưa gửi
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="reporting-summary">
            <Clock3 size={15} />
            {remaining
              ? `${remaining} nhân viên chưa gửi báo cáo hôm nay`
              : "Tất cả nhân viên đã gửi báo cáo"}
          </div>
        </section>
      </div>
    </>
  );
}
