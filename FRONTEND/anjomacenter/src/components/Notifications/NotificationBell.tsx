import { Bell, Clock, Trash2, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Button } from "../ui/button";
import { useAbonnementsExpires } from "../../hooks/useAbonnementsExpires";

const formatDate = (valeur?: string) => {
  if (!valeur) return "—";
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(valeur);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : valeur;
};

export default function NotificationBell() {
  const navigate = useNavigate();
  const { expires, loading, supprimer } = useAbonnementsExpires();
  const nombre = expires.length;

  const handleSupprimer = async (id: number) => {
    if (!window.confirm("Supprimer définitivement cet abonnement expiré ?")) return;
    try {
      await supprimer(id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Erreur lors de la suppression");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={
              nombre > 0
                ? `${nombre} abonnement${nombre > 1 ? "s" : ""} expiré${nombre > 1 ? "s" : ""}`
                : "Aucune notification"
            }
            className="relative text-gray-600 hover:bg-blue-50 hover:text-blue-600"
          />
        }
      >
        <Bell size={21} />
        {nombre > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white">
            {nombre > 9 ? "9+" : nombre}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-80">
        <div className="flex items-center justify-between gap-2 px-1.5 py-1">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <TriangleAlert className="size-4 text-destructive" />
            Abonnements expirés
          </span>
          {nombre > 0 && (
            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
              {nombre}
            </span>
          )}
        </div>

        <DropdownMenuSeparator />

        {loading && (
          <p className="px-2 py-3 text-sm text-muted-foreground">Chargement des notifications...</p>
        )}

        {!loading && nombre === 0 && (
          <p className="px-2 py-3 text-sm text-muted-foreground">
            Aucun abonnement expiré. Tout est à jour.
          </p>
        )}

        {!loading &&
          expires.map((abonnement) => (
            <div key={abonnement.id} className="flex items-center gap-1">
              <DropdownMenuItem
                onClick={() => navigate(`/abonnementform/${abonnement.id}`)}
                className="flex-1 flex-col items-start gap-0.5 py-2 focus:bg-blue-50"
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="truncate font-medium text-slate-900">
                    {abonnement.client || "Client inconnu"}
                  </span>
                  <span className="shrink-0 text-xs text-destructive">
                    {abonnement.joursExpire > 0
                      ? `expiré depuis ${abonnement.joursExpire} j`
                      : "expiré"}
                  </span>
                </span>
                <span className="flex w-full items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="size-3" />
                  {abonnement.numero_abonnement || `#${abonnement.id}`} · fin{" "}
                  {formatDate(abonnement.dateFin)}
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onClick={() => handleSupprimer(abonnement.id)}
                aria-label={`Supprimer l'abonnement de ${abonnement.client || "Client inconnu"}`}
                className="px-2 focus:bg-destructive/10"
              >
                <Trash2 />
              </DropdownMenuItem>
            </div>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}