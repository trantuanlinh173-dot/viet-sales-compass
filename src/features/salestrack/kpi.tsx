import { useState } from "react";
import { SlidersHorizontal, SquarePen, Save, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useSales } from "./store";
import { PageHeading, MonthSelect, EmployeeSelect, Avatar, Progress } from "./common";
import { metrics, number, total, zeroValues, achievement, targetKey, type Values } from "./model";
export function KPIView() {
  const s = useSales();
  const [scope, setScope] = useState("all");
  const [mode, setMode] = useState<"weights" | "targets" | null>(null);
  const [employee, setEmployee] = useState("e2");
  const [draft, setDraft] = useState<Values>(zeroValues);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const selected = s.role === "employee" ? s.identity : scope;
  const employees = s.employees.filter((e) => selected === "all" || e.id === selected);
  const openTargets = (id: string) => {
    setEmployee(id);
    setDraft({ ...(s.targets[targetKey(id, s.month)] ?? zeroValues()) });
    setMode("targets");
    setError("");
  };
  const sum = metrics.reduce((v, m) => v + draft[m.key], 0);
  const save = () => {
    if (s.role !== "manager") return;
    if (metrics.some((m) => !Number.isFinite(draft[m.key]) || draft[m.key] < 0)) {
      setError("Chỉ tiêu và trọng số phải là số không âm.");
      return;
    }
    if (mode === "weights" && Math.abs(sum - 100) > 0.0001) {
      setError("Tổng trọng số phải bằng 100%.");
      return;
    }
    if (mode === "targets" && metrics.some((m) => m.count && !Number.isInteger(draft[m.key]))) {
      setError("Chỉ tiêu số lượng phải là số nguyên không âm.");
      return;
    }
    if (mode === "weights") s.setWeights({ ...draft });
    else s.setTargets({ ...s.targets, [targetKey(employee, s.month)]: { ...draft } });
    setMessage("Đã lưu cấu hình. KPI đã được tính lại theo chỉ tiêu và trọng số mới.");
    setMode(null);
  };
  return (
    <>
      <PageHeading
        title="Quản lý KPI"
        subtitle="Chỉ tiêu theo tháng và tỷ lệ hoàn thành có trọng số"
      >
        {s.role === "manager" && (
          <Button
            variant="outline"
            onClick={() => {
              setDraft({ ...s.weights });
              setMode("weights");
              setError("");
            }}
          >
            <SlidersHorizontal />
            <span className="export-label">Cấu hình trọng số</span>
          </Button>
        )}
      </PageHeading>
      <div className="filterbar">
        <div className="flex gap-3 flex-wrap">
          <MonthSelect />
          <EmployeeSelect value={scope} onChange={setScope} all />
        </div>
        <span className="text-[11px] text-muted-foreground flex gap-2 items-center">
          <Target size={15} />
          Tổng trọng số: {number(metrics.reduce((v, m) => v + s.weights[m.key], 0))}%
        </span>
      </div>
      {message && (
        <div role="status" className="notice">
          {message}
        </div>
      )}
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Chỉ tiêu & kết quả tháng {s.month.slice(5)}/2026</h2>
            <p className="panel-subtitle">
              KPI = tổng (thực hiện / chỉ tiêu × trọng số). Chỉ tiêu 0 không đóng góp điểm.
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nhân viên</th>
                {metrics.map((m) => (
                  <th key={m.key}>
                    {m.label}
                    <div className="mt-1 text-[10px]">Trọng số {s.weights[m.key]}%</div>
                  </th>
                ))}
                <th>KPI tổng</th>
                {s.role === "manager" && <th />}
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => {
                const actual = total(
                  s.reports.filter((r) => r.employeeId === e.id && r.date.startsWith(s.month)),
                );
                const t = s.targets[targetKey(e.id, s.month)] ?? zeroValues();
                const score = achievement(actual, t, s.weights);
                return (
                  <tr key={e.id}>
                    <td>
                      <div className="employee-cell">
                        <Avatar employee={e} />
                        <strong>{e.name}</strong>
                      </div>
                    </td>
                    {metrics.map((m) => (
                      <td key={m.key}>
                        <strong className="text-xs">{number(actual[m.key], 1)}</strong>
                        <span className="text-muted-foreground text-[10px]">
                          {" "}
                          / {number(t[m.key], 1)}
                        </span>
                        <div className="w-24 mt-2">
                          <Progress value={t[m.key] ? (actual[m.key] / t[m.key]) * 100 : 0} />
                        </div>
                      </td>
                    ))}
                    <td>
                      <span className={`status ${score < 100 ? "pending" : ""}`}>
                        {number(score, 1)}%
                      </span>
                    </td>
                    {s.role === "manager" && (
                      <td>
                        <Button
                          variant="ghost"
                          size="icon"
                          title={`Chỉnh sửa chỉ tiêu ${e.name}`}
                          aria-label={`Chỉnh sửa chỉ tiêu ${e.name}`}
                          onClick={() => openTargets(e.id)}
                        >
                          <SquarePen />
                        </Button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="notice mt-5">
        Chỉ ghi nhận kết quả kinh doanh đã thực hiện. Cơ hội và giá trị dự kiến không được đưa vào
        KPI.
      </div>
      <Dialog
        open={mode !== null}
        onOpenChange={(v) => {
          if (!v) setMode(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {mode === "weights" ? "Cấu hình trọng số KPI" : "Giao chỉ tiêu tháng"}
            </DialogTitle>
            <DialogDescription>
              {mode === "weights"
                ? "Tổng trọng số của 7 chỉ tiêu phải bằng 100%."
                : `${s.employees.find((e) => e.id === employee)?.name} · Tháng ${s.month.slice(5)}/2026`}
            </DialogDescription>
          </DialogHeader>
          {error && (
            <div role="alert" className="notice error">
              {error}
            </div>
          )}
          <div className="grid gap-4">
            {metrics.map((m) => (
              <div key={m.key} className="grid grid-cols-[minmax(0,1fr)_120px] items-center gap-3">
                <label htmlFor={`target-${m.key}`} className="mb-0">
                  {m.label}
                  <span className="block text-muted-foreground text-[10px] mt-1">
                    {mode === "weights" ? "%" : m.unit}
                  </span>
                </label>
                <input
                  id={`target-${m.key}`}
                  type="number"
                  min={0}
                  step={mode === "targets" && m.count ? 1 : 0.1}
                  value={draft[m.key]}
                  onChange={(e) => setDraft({ ...draft, [m.key]: Number(e.target.value) })}
                />
              </div>
            ))}
          </div>
          {mode === "weights" && (
            <p className={Math.abs(sum - 100) < 0.0001 ? "text-primary" : "text-destructive"}>
              Tổng trọng số: {number(sum, 1)}%
            </p>
          )}
          <Button onClick={save}>
            <Save />
            Lưu cấu hình
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
