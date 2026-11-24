import { useState } from "react";
import { SquarePen, GitBranch, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { PageHeading, EmployeeSelect } from "./common";
import { useSales } from "./store";
import {
  latestSnapshots,
  stages,
  products,
  DEMO_TODAY,
  number,
  displayDate,
  type Pipeline,
} from "./model";
export function PipelineView() {
  const s = useSales();
  return <PipelineForm key={`${s.role}:${s.identity}`} />;
}
function PipelineForm() {
  const s = useSales();
  const [date, setDate] = useState(DEMO_TODAY);
  const [employee, setEmployee] = useState("all");
  const [product, setProduct] = useState("all");
  const [open, setOpen] = useState(false);
  const [editEmployee, setEditEmployee] = useState(s.role === "employee" ? s.identity : "e2");
  const [editProduct, setEditProduct] = useState(products[0] ?? "Vay cá nhân");
  const [draft, setDraft] = useState<Pipeline[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const scope = s.role === "employee" ? s.identity : employee;
  const latest = latestSnapshots(s.pipeline, date).filter(
    (r) => scope === "all" || r.employeeId === scope,
  );
  const rows = latest.filter((r) => product === "all" || r.product === product);
  const load = (id: string, p: string) => {
    setEditEmployee(id);
    setEditProduct(p);
    setDraft(
      stages.map(
        (_, stage) =>
          latestSnapshots(s.pipeline, date).find(
            (r) => r.employeeId === id && r.product === p && r.stage === stage,
          ) ?? { employeeId: id, date, product: p, stage, count: 0, value: 0 },
      ),
    );
    setError("");
  };
  const save = () => {
    if (!date || date > DEMO_TODAY) {
      setError("Ngày cập nhật không hợp lệ.");
      return;
    }
    if (
      draft.some(
        (r) =>
          !Number.isInteger(r.count) || r.count < 0 || !Number.isFinite(r.value) || r.value < 0,
      )
    ) {
      setError("Số cơ hội phải là số nguyên không âm. Giá trị dự kiến phải không âm.");
      return;
    }
    if (draft.some((r) => r.count === 0 && r.value > 0)) {
      setError("Cơ hội bằng 0 phải có giá trị bằng 0.");
      return;
    }
    if (!s.employees.find((e) => e.id === editEmployee)?.active) {
      setError("Tài khoản đang tạm ngưng.");
      return;
    }
    const base = latestSnapshots(s.pipeline, date)
      .filter((r) => r.employeeId === editEmployee && r.product !== editProduct)
      .map((r) => ({ ...r, date }));
    s.setPipeline([
      ...s.pipeline.filter((r) => !(r.employeeId === editEmployee && r.date === date)),
      ...base,
      ...draft.map((r) => ({ ...r, date })),
    ]);
    setOpen(false);
    setMessage(`Đã cập nhật ảnh chụp cơ hội ngày ${displayDate(date)}.`);
  };
  const ongoing = rows.filter((r) => r.stage < 5);
  return (
    <>
      <PageHeading
        title="Cơ hội kinh doanh"
        subtitle="Giá trị dự kiến theo sản phẩm và giai đoạn, tách biệt với kết quả thực hiện"
      >
        <Button
          onClick={() => {
            load(editEmployee, editProduct);
            setOpen(true);
          }}
        >
          <SquarePen />
          <span className="export-label">Cập nhật cơ hội</span>
        </Button>
      </PageHeading>
      <div className="filterbar">
        <div className="flex flex-wrap gap-3">
          <EmployeeSelect value={employee} onChange={setEmployee} all />
          <select
            aria-label="Sản phẩm"
            value={product}
            onChange={(e) => setProduct(e.target.value)}
          >
            <option value="all">Tất cả sản phẩm</option>
            {products.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Ngày chụp cơ hội"
            value={date}
            max={DEMO_TODAY}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>
      {message && (
        <div role="status" className="notice">
          {message}
        </div>
      )}
      <div className="stat-grid">
        <div className="panel stat-card">
          <div className="stat-top">
            Cơ hội đang xử lý
            <GitBranch size={18} />
          </div>
          <div className="stat-value">
            {number(ongoing.reduce((v, r) => v + r.count, 0))}
            <small>cơ hội</small>
          </div>
        </div>
        <div className="panel stat-card">
          <div className="stat-top">Giá trị dự kiến</div>
          <div className="stat-value">
            {number(ongoing.reduce((v, r) => v + r.value, 0))}
            <small>triệu</small>
          </div>
        </div>
        <div className="panel stat-card">
          <div className="stat-top">Chờ giải ngân</div>
          <div className="stat-value">
            {number(rows.filter((r) => r.stage === 4).reduce((v, r) => v + r.value, 0))}
            <small>triệu</small>
          </div>
        </div>
        <div className="panel stat-card">
          <div className="stat-top">Cơ hội thành công</div>
          <div className="stat-value">
            {number(rows.filter((r) => r.stage === 5).reduce((v, r) => v + r.count, 0))}
            <small>cơ hội</small>
          </div>
        </div>
      </div>
      <div className="notice">
        Ảnh chụp gần nhất của mỗi nhân viên tính đến {displayDate(date)}. Không cộng dồn qua các
        ngày; không tính vào KPI thực hiện.
      </div>
      <div className="pipeline-grid">
        {stages.map((stage, i) => (
          <section className="pipeline-column" key={stage}>
            <h2>
              {stage}
              <span className="text-muted-foreground">
                {rows.filter((r) => r.stage === i).reduce((v, r) => v + r.count, 0)}
              </span>
            </h2>
            {products
              .filter((p) => product === "all" || p === product)
              .map((p) => {
                const group = rows.filter((r) => r.product === p && r.stage === i);
                return (
                  <div className="panel pipeline-item" key={p}>
                    <h3>{p}</h3>
                    <strong>{number(group.reduce((v, r) => v + r.value, 0))}</strong>
                    <span className="text-[10px] text-muted-foreground ml-1">triệu</span>
                    <p>{group.reduce((v, r) => v + r.count, 0)} cơ hội</p>
                  </div>
                );
              })}
          </section>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cập nhật cơ hội kinh doanh</DialogTitle>
            <DialogDescription>
              Ảnh chụp ngày {displayDate(date)} · Giá trị dự kiến tính bằng triệu đồng.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-3">
            <EmployeeSelect
              value={editEmployee}
              activeOnly
              onChange={(id) => load(id, editProduct)}
            />
            <select
              aria-label="Sản phẩm cập nhật"
              value={editProduct}
              onChange={(e) => load(editEmployee, e.target.value)}
            >
              {products.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          {error && (
            <div role="alert" className="notice error">
              {error}
            </div>
          )}
          <div className="overflow-auto">
            <table>
              <thead>
                <tr>
                  <th>Giai đoạn</th>
                  <th>Số cơ hội</th>
                  <th>Giá trị dự kiến</th>
                </tr>
              </thead>
              <tbody>
                {draft.map((r, i) => (
                  <tr key={r.stage}>
                    <td className="text-xs">{stages[r.stage]}</td>
                    <td>
                      <input
                        aria-label={`${stages[r.stage]} số cơ hội`}
                        type="number"
                        min={0}
                        step={1}
                        value={r.count}
                        onChange={(e) =>
                          setDraft(
                            draft.map((x, j) =>
                              j === i ? { ...x, count: Number(e.target.value) } : x,
                            ),
                          )
                        }
                      />
                    </td>
                    <td>
                      <input
                        aria-label={`${stages[r.stage]} giá trị`}
                        type="number"
                        min={0}
                        step={0.1}
                        value={r.value}
                        onChange={(e) =>
                          setDraft(
                            draft.map((x, j) =>
                              j === i ? { ...x, value: Number(e.target.value) } : x,
                            ),
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button onClick={save}>
            <Save />
            Lưu ảnh chụp cơ hội
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
