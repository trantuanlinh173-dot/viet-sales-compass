import { metrics, displayDate, type Employee, type SalesReport, type Metric } from "./model";
export async function exportReports(
  rows: SalesReport[],
  employees: Employee[],
  format: "xlsx" | "csv",
  metric: Metric | "all" = "all",
) {
  const selected = metrics.filter((m) => metric === "all" || m.key === metric);
  const data = rows.map((r) => ({
    Ngày: displayDate(r.date),
    "Nhân viên": employees.find((e) => e.id === r.employeeId)?.name ?? r.employeeId,
    ...Object.fromEntries(selected.map((m) => [`${m.label} (${m.unit})`, r.values[m.key]])),
  }));
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.json_to_sheet(data, {
    header: ["Ngày", "Nhân viên", ...selected.map((m) => `${m.label} (${m.unit})`)],
  });
  if (format === "xlsx") {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Kết quả kinh doanh");
    XLSX.writeFile(book, "SalesTrack-bao-cao.xlsx");
  } else {
    const blob = new Blob(["\ufeff" + XLSX.utils.sheet_to_csv(sheet)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "SalesTrack-bao-cao.csv";
    link.click();
    URL.revokeObjectURL(url);
  }
}
