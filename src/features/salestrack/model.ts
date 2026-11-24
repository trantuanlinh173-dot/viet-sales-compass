export const DEMO_TODAY = "2026-11-24";
export const metrics = [
  {
    key: "loan",
    label: "Tăng trưởng dư nợ",
    unit: "triệu đồng",
    count: false,
    negative: true,
    target: 4000,
    weight: 30,
  },
  {
    key: "deposit",
    label: "Tăng trưởng huy động",
    unit: "triệu đồng",
    count: false,
    negative: true,
    target: 6000,
    weight: 25,
  },
  {
    key: "customers",
    label: "Khách hàng mới",
    unit: "khách hàng",
    count: true,
    negative: false,
    target: 25,
    weight: 10,
  },
  {
    key: "disbursement",
    label: "Doanh số giải ngân",
    unit: "triệu đồng",
    count: false,
    negative: false,
    target: 5500,
    weight: 15,
  },
  {
    key: "cards",
    label: "Thẻ phát hành",
    unit: "thẻ",
    count: true,
    negative: false,
    target: 20,
    weight: 10,
  },
  {
    key: "accounts",
    label: "Tài khoản mới",
    unit: "tài khoản",
    count: true,
    negative: false,
    target: 35,
    weight: 5,
  },
  {
    key: "fees",
    label: "Thu phí dịch vụ",
    unit: "triệu đồng",
    count: false,
    negative: false,
    target: 40,
    weight: 5,
  },
] as const;
export type Metric = (typeof metrics)[number]["key"];
export type Values = Record<Metric, number>;
export type Employee = {
  id: string;
  name: string;
  initials: string;
  role: "manager" | "employee";
  active: boolean;
  color: number;
};
export type SalesReport = { employeeId: string; date: string; values: Values };
export const activityLabels = [
  "Cuộc gọi",
  "Cuộc gặp",
  "Tư vấn",
  "Chăm sóc khách hàng",
  "Tìm kiếm khách hàng",
  "Hồ sơ tiếp nhận",
];
export type Activity = { employeeId: string; date: string; counts: number[] };
export const stages = [
  "Tiếp cận",
  "Tư vấn",
  "Hoàn thiện hồ sơ",
  "Chờ phê duyệt",
  "Chờ giải ngân",
  "Thành công",
  "Không thành công",
];
export const products = ["Vay cá nhân", "Vay kinh doanh", "Tiền gửi", "Thẻ tín dụng"];
export type Pipeline = {
  employeeId: string;
  date: string;
  product: string;
  stage: number;
  count: number;
  value: number;
};
export type Targets = Record<string, Values>;
export const zeroValues = (): Values => ({
  loan: 0,
  deposit: 0,
  customers: 0,
  disbursement: 0,
  cards: 0,
  accounts: 0,
  fees: 0,
});
export const number = (value: number, decimals = 0) =>
  value.toLocaleString("vi-VN", { maximumFractionDigits: decimals });
export const displayDate = (date: string) => date.split("-").reverse().join("/");
export const employeeSeed: Employee[] = [
  { id: "e1", name: "Nguyễn Minh Anh", initials: "MA", role: "manager", active: true, color: 0 },
  { id: "e2", name: "Trần Hoàng Nam", initials: "HN", role: "employee", active: true, color: 1 },
  { id: "e3", name: "Lê Thu Hà", initials: "TH", role: "employee", active: true, color: 2 },
  { id: "e4", name: "Phạm Đức Huy", initials: "DH", role: "employee", active: true, color: 3 },
  { id: "e5", name: "Vũ Ngọc Mai", initials: "NM", role: "employee", active: true, color: 4 },
  { id: "e6", name: "Đặng Quang Minh", initials: "QM", role: "employee", active: true, color: 1 },
  { id: "e7", name: "Bùi Khánh Linh", initials: "KL", role: "employee", active: true, color: 2 },
  { id: "e8", name: "Đỗ Tuấn Kiệt", initials: "TK", role: "employee", active: true, color: 3 },
];
export const targetKey = (employeeId: string, month: string) => `${employeeId}:${month}`;
export function seedTargets(): Targets {
  const targets: Targets = {};
  for (const month of ["2026-10", "2026-11", "2026-12"])
    for (const e of employeeSeed) {
      targets[targetKey(e.id, month)] = Object.fromEntries(
        metrics.map((m) => [m.key, m.target]),
      ) as Values;
    }
  return targets;
}
export function seedReports(): SalesReport[] {
  const rows: SalesReport[] = [];
  for (const month of ["2026-10", "2026-11"])
    employeeSeed.forEach((employee, i) => {
      const days = month === "2026-10" ? 30 : i < 6 ? 24 : 23;
      for (let day = 1; day <= days; day++) {
        if (day % 7 === 0) continue;
        const factor = (1.32 - i * 0.065) * (month === "2026-10" ? 0.76 : 1);
        rows.push({
          employeeId: employee.id,
          date: `${month}-${String(day).padStart(2, "0")}`,
          values: {
            loan: day % 9 === 0 ? -80 : Math.round((145 + day * 5) * factor),
            deposit: day % 11 === 0 ? -120 : Math.round((210 + day * 6) * factor),
            customers: day % 3 === 0 ? 2 : 1,
            disbursement: Math.round((195 + day * 6) * factor),
            cards: day % (i + 2) === 0 ? 2 : 1,
            accounts: day % 3 === 0 ? 3 : 1,
            fees: Math.round((1.3 + day * 0.035) * factor * 10) / 10,
          },
        });
      }
    });
  return rows;
}
export function seedPipeline(): Pipeline[] {
  return employeeSeed.flatMap((e, i) =>
    ["2026-11-20", DEMO_TODAY].flatMap((date) =>
      products.flatMap((product, p) =>
        stages.map((_, stage) => ({
          employeeId: e.id,
          date,
          product,
          stage,
          count: ((i + p + stage) % 4) + 1,
          value: Math.round((7 - stage) * (p === 3 ? 35 : 190) * (1 + i * 0.1)),
        })),
      ),
    ),
  );
}
export const total = (reports: SalesReport[]): Values =>
  reports.reduce((sum, row) => {
    metrics.forEach((m) => {
      sum[m.key] += row.values[m.key];
    });
    return sum;
  }, zeroValues());
export const achievement = (actual: Values, target: Values, weights: Values) =>
  metrics.reduce(
    (score, m) =>
      score + (target[m.key] > 0 ? (actual[m.key] / target[m.key]) * weights[m.key] : 0),
    0,
  );
export function validateValues(values: Values): string | null {
  for (const m of metrics) {
    const value = values[m.key];
    if (!Number.isFinite(value)) return `${m.label}: vui lòng nhập số hợp lệ.`;
    if (!m.negative && value < 0) return `${m.label} không được âm.`;
    if (m.count && !Number.isInteger(value)) return `${m.label} phải là số nguyên không âm.`;
  }
  return null;
}
export function addReport(reports: SalesReport[], row: SalesReport): SalesReport[] {
  const error = validateValues(row.values);
  if (error) throw new Error(error);
  if (reports.some((r) => r.date === row.date && r.employeeId === row.employeeId))
    throw new Error("Nhân viên đã có báo cáo trong ngày này. Chọn chỉnh sửa báo cáo hiện có.");
  return [...reports, row];
}
export function latestSnapshots(rows: Pipeline[], date: string): Pipeline[] {
  const latest: Record<string, string> = {};
  for (const row of rows)
    if (row.date <= date && row.date > (latest[row.employeeId] ?? ""))
      latest[row.employeeId] = row.date;
  return rows.filter((row) => row.date === latest[row.employeeId]);
}
export function filterReports(
  rows: SalesReport[],
  start: string,
  end: string,
  employeeId = "all",
): SalesReport[] {
  return rows.filter(
    (r) =>
      r.date >= start && r.date <= end && (employeeId === "all" || r.employeeId === employeeId),
  );
}
export const defaultWeights = () =>
  Object.fromEntries(metrics.map((m) => [m.key, m.weight])) as Values;
