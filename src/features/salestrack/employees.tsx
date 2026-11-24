import { useState } from "react";
import { Search, Users, SquarePen, Save, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { PageHeading, Avatar, MonthSelect } from "./common";
import { useSales } from "./store";
import { metrics, number, total, targetKey, zeroValues, achievement, type Employee } from "./model";
export function EmployeesView() {
  const s = useSales();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [draft, setDraft] = useState<Employee | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const employees = s.employees.filter(
    (e) =>
      (s.role === "manager" || e.id === s.identity) &&
      e.name.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")) &&
      (status === "all" || e.active === (status === "active")),
  );
  const save = () => {
    if (!draft || s.role !== "manager") return;
    setError("");
    if (
      !s.employees.some((e) => e.id !== draft.id && e.active && e.role === "manager") &&
      (!draft.active || draft.role !== "manager")
    ) {
      setError("Nhóm phải còn ít nhất một quản lý đang hoạt động.");
      return;
    }
    s.setEmployees(s.employees.map((e) => (e.id === draft.id ? draft : e)));
    setMessage(`Đã cập nhật tài khoản ${draft.name}.`);
    setDraft(null);
  };
  return (
    <>
      <PageHeading
        title={s.role === "manager" ? "Quản lý nhân viên" : "Thông tin của tôi"}
        subtitle="Danh sách nhóm, trạng thái tài khoản và chỉ tiêu được giao"
      >
        <span className="status">
          <Users size={14} />
          {s.role === "manager" ? "8 nhân viên" : "Tài khoản giả lập"}
        </span>
      </PageHeading>
      <div className="filterbar">
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search size={16} className="absolute top-3 left-3 text-muted-foreground" />
            <input
              aria-label="Tìm nhân viên"
              className="pl-9"
              placeholder="Tìm tên nhân viên…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Trạng thái tài khoản"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="inactive">Tạm ngưng</option>
          </select>
        </div>
        <MonthSelect />
      </div>
      {message && (
        <div role="status" className="notice">
          {message}
        </div>
      )}
      <section className="panel">
        <div className="panel-heading">
          <h2>Đội ngũ kinh doanh</h2>
          <span className="text-xs text-muted-foreground">{employees.length} tài khoản</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Chỉ tiêu dư nợ</th>
                <th>Chỉ tiêu huy động</th>
                <th>KPI tháng</th>
                {s.role === "manager" && <th />}
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => {
                const target = s.targets[targetKey(e.id, s.month)] ?? zeroValues();
                const actual = total(
                  s.reports.filter((r) => r.employeeId === e.id && r.date.startsWith(s.month)),
                );
                return (
                  <tr key={e.id}>
                    <td>
                      <div className="employee-cell">
                        <Avatar employee={e} />
                        <div>
                          <strong>{e.name}</strong>
                          <small>NV{e.id.slice(1).padStart(3, "0")} · Tài khoản minh họa</small>
                        </div>
                      </div>
                    </td>
                    <td>{e.role === "manager" ? "Quản lý" : "Nhân viên"}</td>
                    <td>
                      <span className={`status ${e.active ? "" : "inactive"}`}>
                        {e.active ? "Đang hoạt động" : "Tạm ngưng"}
                      </span>
                    </td>
                    <td>{number(target.loan)} triệu</td>
                    <td>{number(target.deposit)} triệu</td>
                    <td>{number(achievement(actual, target, s.weights), 1)}%</td>
                    {s.role === "manager" && (
                      <td>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Chỉnh sửa tài khoản ${e.name}`}
                          title={`Chỉnh sửa tài khoản ${e.name}`}
                          onClick={() => {
                            setDraft({ ...e });
                            setError("");
                          }}
                        >
                          <SquarePen />
                        </Button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {employees.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted-foreground">
                    Không tìm thấy nhân viên.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <div className="notice mt-6 flex items-center gap-2">
        <ShieldCheck size={16} />
        Vai trò chỉ được mô phỏng trong bản trải nghiệm, không phải tài khoản đăng nhập thực.
      </div>
      <Dialog
        open={draft !== null}
        onOpenChange={(v) => {
          if (!v) setDraft(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quản lý tài khoản</DialogTitle>
            <DialogDescription>{draft?.name} · Tài khoản giả lập</DialogDescription>
          </DialogHeader>
          {error && (
            <div className="notice error" role="alert">
              {error}
            </div>
          )}
          {draft && (
            <>
              <div>
                <label>Vai trò</label>
                <select
                  className="w-full"
                  aria-label="Vai trò tài khoản"
                  value={draft.role}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      role: e.target.value === "manager" ? "manager" : "employee",
                    })
                  }
                >
                  <option value="manager">Quản lý</option>
                  <option value="employee">Nhân viên</option>
                </select>
              </div>
              <div>
                <label>Trạng thái</label>
                <select
                  className="w-full"
                  aria-label="Trạng thái chỉnh sửa"
                  value={draft.active ? "active" : "inactive"}
                  onChange={(e) => setDraft({ ...draft, active: e.target.value === "active" })}
                >
                  <option value="active">Đang hoạt động</option>
                  <option value="inactive">Tạm ngưng</option>
                </select>
              </div>
              <Button onClick={save}>
                <Save />
                Lưu thay đổi
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
