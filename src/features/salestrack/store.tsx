import { createContext, useContext, useState, type ReactNode } from "react";
import {
  employeeSeed,
  seedReports,
  seedTargets,
  seedPipeline,
  defaultWeights,
  type Employee,
  type SalesReport,
  type Activity,
  type Pipeline,
  type Targets,
  type Values,
} from "./model";
function useDemoState() {
  const [employees, setEmployees] = useState<Employee[]>(employeeSeed);
  const [reports, setReports] = useState<SalesReport[]>(seedReports);
  const [activities, setActivities] = useState<Activity[]>(() =>
    employeeSeed.map((e, i) => ({
      employeeId: e.id,
      date: "2026-11-24",
      counts: [24 + i * 3, 4, 6, 8, 5, 3],
    })),
  );
  const [pipeline, setPipeline] = useState<Pipeline[]>(seedPipeline);
  const [targets, setTargets] = useState<Targets>(seedTargets);
  const [weights, setWeights] = useState<Values>(defaultWeights);
  const [role, setRole] = useState<"manager" | "employee">("manager");
  const [identity, setIdentity] = useState("e2");
  const [month, setMonth] = useState("2026-11");
  const [employeeFilter, setEmployeeFilter] = useState("all");
  return {
    employees,
    setEmployees,
    reports,
    setReports,
    activities,
    setActivities,
    pipeline,
    setPipeline,
    targets,
    setTargets,
    weights,
    setWeights,
    role,
    setRole,
    identity,
    setIdentity,
    month,
    setMonth,
    employeeFilter,
    setEmployeeFilter,
  };
}
type Store = ReturnType<typeof useDemoState>;
const Context = createContext<Store | null>(null);
export function SalesProvider({ children }: { children: ReactNode }) {
  const state = useDemoState();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useSales() {
  const state = useContext(Context);
  if (!state) throw new Error("SalesProvider is required");
  return state;
}
