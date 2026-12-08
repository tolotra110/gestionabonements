import { useEffect, useState } from "react";
import { User, Mail, Lock, AlertCircle, CheckCircle } from "lucide-react";
import { Sidebare } from "../../components/Sidebar/Sidebare";
import Navbar from "../../components/Navbar/Navbar";
import { authService } from "../../services/authService";
import { useAuth } from "../../contexts/auth";

export default function Parametre() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Profile settings
  const [profile, setProfile] = useState({
    email: user?.email || "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        // Email already in user object from auth context
      } catch (e) {
        console.error(e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [user]);

  const showMessage = (type: "success" | "error", text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    
    if (profile.newPassword && profile.newPassword !== profile.confirmPassword) {
      showMessage("error", "Les nouveaux mots de passe ne correspondent pas");
      return;
    }
    if (profile.newPassword && profile.newPassword.length < 8) {
      showMessage("error", "Le nouveau mot de passe doit contenir au moins 8 caractères");
      return;
    }
    try {
      setSaving(true);
      const payload = {
        email: profile.email.trim().toLowerCase(),
        currentPassword: profile.currentPassword || undefined,
        newPassword: profile.newPassword || undefined,
      };
      await authService.updateProfile(payload);
      showMessage("success", "Profil mis à jour");
      setProfile((p) => ({ ...p, currentPassword: "", newPassword: "", confirmPassword: "" }));
    } catch (e) {
      showMessage("error", e instanceof Error ? e.message : "Erreur lors de la mise à jour");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen bg-slate-50">
        <Sidebare />
        <div className="min-w-0 flex-1">
          <Navbar />
          <main className="p-6">
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className=" min-h-screen   w-full bg-slate-50">
      <Sidebare />

      <div className="min-w-0 ml-60 ">
        <Navbar />

        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-800">PARAMÈTRES</h1>
            <p className="text-sm text-slate-500">Gestion du profil utilisateur</p>
          </div>

          {message && (
            <div
              className={`mb-4 flex items-center gap-2 rounded-lg p-3 ${
                message.type === "success"
                  ? "bg-green-50 border border-green-200 text-green-700"
                  : "bg-red-50 border border-red-200 text-red-700"
              }`}
              role="alert"
            >
              {message.type === "success" ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
              <span>{message.text}</span>
            </div>
          )}

          <div className="max-w-xl">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <User className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-slate-800">Mon profil</h2>
              </div>

              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                    Adresse e-mail
                  </label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={profile.email}
                      onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-white pl-11 pr-4 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                      placeholder="votre@email.com"
                      disabled={saving}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="currentPassword" className="block text-sm font-medium text-slate-700">
                    Mot de passe actuel
                  </label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      value={profile.currentPassword}
                      onChange={(e) => setProfile((p) => ({ ...p, currentPassword: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-white pl-11 pr-11 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                      placeholder="••••••••"
                      disabled={saving}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Laisser vide si vous ne souhaitez pas changer le mot de passe
                  </p>
                </div>

                <div>
                  <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700">
                    Nouveau mot de passe
                  </label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="newPassword"
                      type="password"
                      autoComplete="new-password"
                      value={profile.newPassword}
                      onChange={(e) => setProfile((p) => ({ ...p, newPassword: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-white pl-11 pr-11 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                      placeholder="•••••••• (min 8 caractères)"
                      disabled={saving}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
                    Confirmer le nouveau mot de passe
                  </label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      value={profile.confirmPassword}
                      onChange={(e) => setProfile((p) => ({ ...p, confirmPassword: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-white pl-11 pr-11 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                      placeholder="••••••••"
                      disabled={saving}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Mise à jour..." : "Mettre à jour le profil"}
                </button>
              </form>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
