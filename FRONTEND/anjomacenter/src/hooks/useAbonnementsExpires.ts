import { useCallback, useEffect, useRef, useState } from "react";
import type { Abonnement } from "../types/abonemment";
import { abonnementService } from "../services/abonnementService";

const INTERVALLE_RAFRAICHISSEMENT = 5 * 60 * 1000;

const parseDateFin = (valeur?: string): Date | null => {
  if (!valeur) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(valeur);
  if (!iso) return null;
  const date = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  return Number.isNaN(date.getTime()) ? null : date;
};

export const estExpire = (abonnement: Abonnement): boolean => {
  const statut = (abonnement.statut ?? "").toUpperCase();
  if (statut === "EXPIRÉ" || statut === "EXPIRE") return true;

  const dateFin = parseDateFin(abonnement.dateFin);
  if (!dateFin) return false;

  const aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);
  return dateFin.getTime() < aujourdhui.getTime();
};

export interface AbonnementExpire extends Abonnement {
  joursExpire: number;
}

const avecJoursExpire = (abonnement: Abonnement): AbonnementExpire => {
  const dateFin = parseDateFin(abonnement.dateFin);
  let joursExpire = 0;
  if (dateFin) {
    const aujourdhui = new Date();
    aujourdhui.setHours(0, 0, 0, 0);
    joursExpire = Math.max(
      0,
      Math.floor((aujourdhui.getTime() - dateFin.getTime()) / (24 * 60 * 60 * 1000))
    );
  }
  return { ...abonnement, joursExpire };
};

export function useAbonnementsExpires() {
  const [expires, setExpires] = useState<AbonnementExpire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const montee = useRef(true);

  const charger = useCallback(async () => {
    try {
      const abonnements = await abonnementService.list();
      if (!montee.current) return;
      const liste = abonnements
        .filter(estExpire)
        .map(avecJoursExpire)
        .sort((a, b) => b.joursExpire - a.joursExpire);
      setExpires(liste);
      setError(null);
    } catch (e) {
      if (montee.current) {
        setError(e instanceof Error ? e.message : "Impossible de charger les notifications.");
      }
    } finally {
      if (montee.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    montee.current = true;
    charger();
    const intervalle = window.setInterval(charger, INTERVALLE_RAFRAICHISSEMENT);
    return () => {
      montee.current = false;
      window.clearInterval(intervalle);
    };
  }, [charger]);

  const supprimer = useCallback(
    async (id: number) => {
      await abonnementService.remove(id);
      await charger();
    },
    [charger]
  );

  return { expires, loading, error, rafraichir: charger, supprimer };
}