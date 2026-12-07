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
    return {
      montantRecette: Number(match[1]),
      montantDepense: Number(match[2]),
    };
  }
  return { montantRecette: 0, montantDepense: 0 };
}

function getRecetteFromOperation(operation: CaisseOperation): number {
  const { montantRecette } = parseMotifMontants(operation.motif);
  if (montantRecette > 0) return montantRecette;
  const type = operation.type;
  const montant = parseMontant(operation.montant);
  return type === "RECETTE" ? montant : 0;
}

function buildMonthlyRevenueData(operations: CaisseOperation[]): { mois: string; total: number }[] {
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

  return labels.map((mois, i) => ({ mois, total: totals[i] }));
}

export default function MonthlyRevenueChart() {
  const [operations, setOperations] = useState<CaisseOperation[]>([]);
  const [loading, setLoading] = useState(true);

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
    return () => {
      mounted = false;
    };
  }, []);

  const data = useMemo(() => buildMonthlyRevenueData(operations), [operations]);
  const totalGeneral = useMemo(() => data.reduce((sum, d) => sum + d.total, 0), [data]);

  return (
    <div className="m-3 h-120 w-132 rounded-2xl border border-gray-100 bg-white p-6 shadow-lg">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-900">Total des recettes mensuelles</h2>
        <p className="mt-1 text-sm text-gray-500">Évolution du chiffre d&apos;affaires par mois</p>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500">Total général</p>
          <p className="text-sm font-medium text-slate-800">
            {totalGeneral.toLocaleString("fr-FR")} Ar
          </p>
        </div>
        <p className="text-sm text-slate-600">
          12 mois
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
              <XAxis dataKey="mois" tick={{ fontSize: 11 }} />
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