import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { caisseService } from "../../services/caisseService";
import type { CaisseOperation } from "../../types/Caisse";

function parseMontant(valeur: number | string): number {
  const n = Number(String(valeur).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function parseMotifMontants(motif: string) {
  const match = motif.match(/^R:([\d.]+)\|D:([\d.]+)\|(.*)$/);
  if (match) {
    return { montantRecette: Number(match[1]), montantDepense: Number(match[2]) };
  }
  return { montantRecette: 0, montantDepense: 0 };
}

function getRecetteFromOperation(operation: CaisseOperation): number {
  const { montantRecette } = parseMotifMontants(operation.motif);
  if (montantRecette > 0) return montantRecette;
  const montant = parseMontant(operation.montant);
  return operation.type === "RECETTE" ? montant : 0;
}

function buildMonthlyRevenueData(operations: CaisseOperation[]): { name: string; total: number }[] {
  const labels = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
  const year = new Date().getFullYear();
  const yearStr = String(year);
  const totals = Array(12).fill(0);

  for (const op of operations) {
    const date = op.date_operation;
    if (!date) continue;
    const iso = /^(\d{4})-(\d{2})/.exec(date);
    if (!iso) continue;
    const [, y, m] = iso;
    if (y !== yearStr) continue;
    const monthIndex = Number(m) - 1;
    if (monthIndex >= 0 && monthIndex < 12) {
      totals[monthIndex] += getRecetteFromOperation(op);
    }
  }

  return labels.map((name, i) => ({ name, total: totals[i] }));
}

function getSemaineISO(dateStr: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const day = date.getDay() || 7;
  date.setDate(date.getDate() + 4 - day);
  const yearStart = new Date(date.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function formatSemaineLabel(isoWeek: string): string {
  const [year, w] = isoWeek.split("-W");
  const weekNum = Number(w);
  const jan4 = new Date(Number(year), 0, 4);
  const monday = new Date(jan4);
  monday.setDate(jan4.getDate() - ((jan4.getDay() || 7) - 1) + (weekNum - 1) * 7);
  const end = new Date(monday);
  end.setDate(monday.getDate() + 6);
  const fmt = (d: Date) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  return `${fmt(monday)}–${fmt(end)}`;
}

function buildWeeklyRevenueData(operations: CaisseOperation[]): { name: string; total: number }[] {
  const map = new Map<string, number>();

  for (const op of operations) {
    const semaine = getSemaineISO(op.date_operation);
    if (!semaine) continue;
    map.set(semaine, (map.get(semaine) ?? 0) + getRecetteFromOperation(op));
  }

  const now = new Date();
  const currentWeek = getSemaineISO(now.toISOString().slice(0, 10))!;
  const semaines: string[] = [];
  for (let i = 3; i >= 0; i--) {
    const [y, w] = currentWeek.split("-W");
    let year = Number(y);
    let week = Number(w) - i;
    while (week <= 0) {
      year -= 1;
      const dec31 = new Date(year, 11, 31);
      const lastWeek = Math.ceil(((dec31.getTime() - new Date(year, 0, 1).getTime()) / 86400000 + 1) / 7);
      week += lastWeek;
    }
    semaines.push(`${year}-W${String(week).padStart(2, "0")}`);
  }

  return semaines.map((semaine) => ({
    name: formatSemaineLabel(semaine),
    total: map.get(semaine) ?? 0,
  }));
}

type Periode = "mensuelle" | "hebdomadaire";

export default function RevenueChart() {
  const [operations, setOperations] = useState<CaisseOperation[]>([]);
  const [loading, setLoading] = useState(true);
  const [periode, setPeriode] = useState<Periode>("mensuelle");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const data = await caisseService.list();
        if (!mounted) return;
        setOperations(data);
      } catch {
        if (!mounted) return;
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const monthlyData = useMemo(() => buildMonthlyRevenueData(operations), [operations]);
  const weeklyData = useMemo(() => buildWeeklyRevenueData(operations), [operations]);

  const data = periode === "mensuelle" ? monthlyData : weeklyData;
  const totalGeneral = useMemo(() => data.reduce((sum, d) => sum + d.total, 0), [data]);

  const isMonthly = periode === "mensuelle";
  const title = isMonthly ? "Total des recettes mensuelles" : "Total des recettes hebdomadaires";
  const subtitle = isMonthly
    ? "Évolution du chiffre d'affaires par mois (année courante)"
    : "4 dernières semaines (lundi–dimanche)";

  return (
    <div className="m-3 h-120 w-132 rounded-2xl border border-gray-100 bg-white p-6 shadow-lg">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
        </div>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setPeriode("mensuelle")}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              isMonthly
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Mensuel
          </button>
          <button
            type="button"
            onClick={() => setPeriode("hebdomadaire")}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              !isMonthly
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Hebdomadaire
          </button>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500">Total général</p>
          <p className="text-sm font-medium text-slate-800">
            {totalGeneral.toLocaleString("fr-FR")} Ar
          </p>
        </div>
        <p className="text-sm text-slate-600">
          {isMonthly ? "12 mois" : "4 semaines"}
        </p>
      </div>

      <div className="h-[300px] w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            Chargement...
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            Aucune donnée
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tickFormatter={(v) => v.toLocaleString("fr-FR")} />
              <Tooltip
                formatter={(value) => [
                  (value ?? 0).toLocaleString("fr-FR") + " Ar",
                  "Recettes",
                ]}
                contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }}
              />
              <Bar
                dataKey="total"
                fill="#021742"
                radius={[4, 4, 0, 0]}
                barSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}