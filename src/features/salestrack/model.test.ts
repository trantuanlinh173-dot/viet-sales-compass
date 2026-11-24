import { describe, it, expect } from "vitest";
import {
  zeroValues,
  validateValues,
  addReport,
  latestSnapshots,
  achievement,
  filterReports,
  employeeSeed,
  seedReports,
  seedTargets,
  defaultWeights,
  total,
  targetKey,
  type Pipeline,
} from "./model";
describe("SalesTrack banking rules", () => {
  it("allows negative net loan growth", () => {
    expect(validateValues({ ...zeroValues(), loan: -125.5 })).toBeNull();
  });
  it("allows negative net deposit growth", () => {
    expect(validateValues({ ...zeroValues(), deposit: -240 })).toBeNull();
  });
  it.each(["customers", "cards", "accounts"] as const)("%s rejects negative counts", (key) => {
    expect(validateValues({ ...zeroValues(), [key]: -1 })).not.toBeNull();
  });
  it.each(["customers", "cards", "accounts"] as const)("%s rejects fractional counts", (key) => {
    expect(validateValues({ ...zeroValues(), [key]: 1.5 })).not.toBeNull();
  });
  it.each(["disbursement", "fees"] as const)("%s rejects negative monetary values", (key) => {
    expect(validateValues({ ...zeroValues(), [key]: -1 })).not.toBeNull();
  });
  it("prevents duplicate employee daily reports", () => {
    const row = { employeeId: "e2", date: "2026-11-24", values: zeroValues() };
    expect(() => addReport([row], row)).toThrow("đã có báo cáo");
    expect(addReport([row], { ...row, employeeId: "e3" })).toHaveLength(2);
  });
  it("never sums snapshots across dates and keeps the latest per employee", () => {
    const base: Pipeline = {
      employeeId: "e2",
      date: "2026-11-20",
      product: "Tiền gửi",
      stage: 1,
      count: 2,
      value: 100,
    };
    const rows = [
      base,
      { ...base, date: "2026-11-24", value: 250 },
      { ...base, employeeId: "e3", value: 70 },
    ];
    expect(latestSnapshots(rows, "2026-11-24").reduce((v, r) => v + r.value, 0)).toBe(320);
    expect(latestSnapshots(rows, "2026-11-21").reduce((v, r) => v + r.value, 0)).toBe(170);
  });
  it("calculates weighted achievement using achieved sales only", () => {
    const values = { ...zeroValues(), loan: 200, deposit: 50 };
    const targets = { ...zeroValues(), loan: 100, deposit: 100 };
    const weights = { ...zeroValues(), loan: 60, deposit: 40 };
    expect(achievement(values, targets, weights)).toBe(140);
  });
  it("excludes zero targets from weighted score", () => {
    expect(achievement({ ...zeroValues(), loan: 100 }, zeroValues(), defaultWeights())).toBe(0);
  });
  it("filters report date boundaries and employee together", () => {
    const rows = seedReports();
    const selected = filterReports(rows, "2026-11-22", "2026-11-24", "e2");
    expect(selected).toHaveLength(3);
    expect(
      selected.every(
        (r) => r.employeeId === "e2" && r.date >= "2026-11-22" && r.date <= "2026-11-24",
      ),
    ).toBe(true);
  });
  it("creates eight fictional employees without sensitive customer fields", () => {
    expect(employeeSeed).toHaveLength(8);
    const row = seedReports()[0];
    expect(row).toBeDefined();
    expect(Object.keys(row ?? {}).sort()).toEqual(["date", "employeeId", "values"]);
  });
  it("keeps configured KPI weights at 100 percent", () => {
    expect(Object.values(defaultWeights()).reduce((a, b) => a + b, 0)).toBe(100);
  });
  it("computes monthly net growth with reductions included", () => {
    const values = total([
      { employeeId: "e2", date: "2026-11-23", values: { ...zeroValues(), loan: 200 } },
      { employeeId: "e2", date: "2026-11-24", values: { ...zeroValues(), loan: -80 } },
    ]);
    expect(values.loan).toBe(120);
  });
  it("provides individual monthly targets", () => {
    expect(seedTargets()[targetKey("e2", "2026-11")]?.loan).toBe(4000);
    expect(seedTargets()[targetKey("e2", "2026-11")]?.deposit).toBe(6000);
  });
});
