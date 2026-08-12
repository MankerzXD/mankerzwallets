import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { Landmark, Plus, Trash2, Save, Building, PlusCircle, Check } from "lucide-react";

interface BankAccount {
  id: string;
  type: "ARS" | "USD";
  title: string;
  titular: string;
  alias: string;
  cbu: string;
  cuit: string;
  banco: string;
  colorClass: string;
}

interface Profile {
  id: string;
  company_name: string;
  tax_id: string;
  logo_url: string;
  payment_details: {
    bankAccounts: BankAccount[];
  };
}

interface ProfileConfigProps {
  userId: string;
  onProfileUpdated: (updatedProfile: Profile) => void;
}

export function ProfileConfig({ userId, onProfileUpdated }: ProfileConfigProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);

  // Form state for adding a new bank account
  const [newAccType, setNewAccType] = useState<"ARS" | "USD">("ARS");
  const [newAccTitle, setNewAccTitle] = useState("");
  const [newAccBanco, setNewAccBanco] = useState("");
  const [newAccAlias, setNewAccAlias] = useState("");
  const [newAccCbu, setNewAccCbu] = useState("");
  const [newAccTitular, setNewAccTitular] = useState("");
  const [newAccCuit, setNewAccCuit] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .single();

        if (error) throw error;

        if (data) {
          setCompanyName(data.company_name || "Mi Negocio");
          setTaxId(data.tax_id || "");
          const details = data.payment_details || {};
          setBankAccounts(details.bankAccounts || []);
        }
      } catch (err: any) {
        console.error("Error al cargar perfil:", err);
        setError("No se pudo cargar el perfil.");
      } finally {
        setLoading(false);
      }
    }

    if (userId) {
      loadProfile();
    }
  }, [userId]);

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccTitle || !newAccBanco || !newAccAlias || !newAccCbu || !newAccTitular || !newAccCuit) {
      setError("Por favor completa todos los campos de la cuenta bancaria.");
      return;
    }

    const colorClass =
      newAccType === "ARS"
        ? "from-[#022c22] to-[#064e3b]" // Emerald dark for ARS
        : "from-[#1e3a8a] to-[#1e1b4b]"; // Blue dark for USD

    const newAccount: BankAccount = {
      id: Math.random().toString(36).substring(2, 9),
      type: newAccType,
      title: newAccTitle,
      banco: newAccBanco,
      alias: newAccAlias,
      cbu: newAccCbu,
      titular: newAccTitular,
      cuit: newAccCuit,
      colorClass,
    };

    setBankAccounts((prev) => [...prev, newAccount]);
    setError("");

    // Clear form
    setNewAccTitle("");
    setNewAccBanco("");
    setNewAccAlias("");
    setNewAccCbu("");
    setNewAccTitular("");
    setNewAccCuit("");
  };

  const handleDeleteAccount = (id: string) => {
    setBankAccounts((prev) => prev.filter((acc) => acc.id !== id));
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setSuccess(false);
    setError("");

    try {
      const updatedData = {
        company_name: companyName,
        tax_id: taxId,
        payment_details: {
          bankAccounts,
        },
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("profiles")
        .update(updatedData)
        .eq("id", userId);

      if (error) throw error;

      setSuccess(true);
      onProfileUpdated({
        id: userId,
        company_name: companyName,
        tax_id: taxId,
        logo_url: "",
        payment_details: {
          bankAccounts,
        },
      });

      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error("Error al guardar perfil:", err);
      setError(err.message || "Ocurrió un error al guardar el perfil.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full text-center py-8">
        <div className="animate-spin inline-block w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full mb-2"></div>
        <p className="text-xs text-slate-400">Cargando datos del perfil...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl space-y-8 bg-slate-900/40 border border-slate-800/80 p-6 md:p-8 rounded-3xl backdrop-blur-md">
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-4 gap-4">
        <div>
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <Building className="h-5 w-5 text-emerald-400" />
            Configuración del Emisor
          </h3>
          <p className="text-xs text-slate-400">
            Define tu marca y tus cuentas bancarias para el facturador.
          </p>
        </div>
        <button
          onClick={handleSaveProfile}
          disabled={saving}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 disabled:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-lg shadow-emerald-500/10"
        >
          {saving ? (
            "Guardando..."
          ) : success ? (
            <>
              <Check className="h-4 w-4 text-emerald-300" /> Guardado
            </>
          ) : (
            <>
              <Save className="h-4 w-4" /> Guardar Cambios
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl p-3 text-xs">
          {error}
        </div>
      )}

      {/* Profile Form */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Nombre del Negocio / Razón Social
          </label>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Ej. Manuel Sanchez Freelance"
            className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>

        <div className="space-y-2">
          <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Identificación Fiscal / CUIT / RUT
          </label>
          <input
            type="text"
            value={taxId}
            onChange={(e) => setTaxId(e.target.value)}
            placeholder="Ej. 20-41559092-0"
            className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Bank Accounts List & Management */}
      <div className="space-y-6">
        <div className="border-t border-slate-800 pt-6">
          <h4 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
            <Landmark className="h-4 w-4 text-emerald-400" />
            Cuentas Bancarias Registradas
          </h4>

          {bankAccounts.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-950/30 p-4 rounded-2xl border border-slate-850 text-center">
              Aún no tienes cuentas de cobro registradas. Agrega una abajo para que aparezcan en el facturador.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {bankAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="flex items-center justify-between p-4 bg-slate-950/60 border border-slate-850 rounded-2xl"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[8px] font-black px-1.5 py-0.5 rounded-md ${
                          acc.type === "ARS" ? "bg-emerald-500/10 text-emerald-400" : "bg-blue-500/10 text-blue-400"
                        }`}
                      >
                        {acc.type}
                      </span>
                      <p className="text-xs font-bold text-slate-200">{acc.title}</p>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {acc.banco} • CBU: {acc.cbu.substring(0, 4)}...
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteAccount(acc.id)}
                    className="p-1.5 text-rose-500 hover:text-rose-400 bg-rose-500/5 hover:bg-rose-500/15 rounded-xl transition-colors cursor-pointer"
                    title="Eliminar Cuenta"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Account Form */}
        <form
          onSubmit={handleAddAccount}
          className="bg-slate-950/40 border border-slate-850 p-5 rounded-2xl space-y-4"
        >
          <h5 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <PlusCircle className="h-4 w-4 text-emerald-400" />
            Agregar Nueva Cuenta Bancaria
          </h5>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-[9px] text-slate-400 font-bold uppercase block">Moneda</label>
              <select
                value={newAccType}
                onChange={(e) => setNewAccType(e.target.value as "ARS" | "USD")}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
              >
                <option value="ARS">Pesos (ARS)</option>
                <option value="USD">Dólares (USD)</option>
              </select>
            </div>

            <div className="space-y-1 sm:col-span-1 md:col-span-2">
              <label className="text-[9px] text-slate-400 font-bold uppercase block">Etiqueta de la Cuenta</label>
              <input
                type="text"
                required
                value={newAccTitle}
                onChange={(e) => setNewAccTitle(e.target.value)}
                placeholder="Ej. Cuenta en Pesos (ARS)"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[9px] text-slate-400 font-bold uppercase block">Banco / Proveedor</label>
              <input
                type="text"
                required
                value={newAccBanco}
                onChange={(e) => setNewAccBanco(e.target.value)}
                placeholder="Ej. Brubank, Galicia"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-[9px] text-slate-400 font-bold uppercase block">Alias</label>
              <input
                type="text"
                required
                value={newAccAlias}
                onChange={(e) => setNewAccAlias(e.target.value)}
                placeholder="Ej. mankerz.alias"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="text-[9px] text-slate-400 font-bold uppercase block">CBU / CVU / Nro Cuenta</label>
              <input
                type="text"
                required
                value={newAccCbu}
                onChange={(e) => setNewAccCbu(e.target.value)}
                placeholder="Ej. 0000012345678912345678"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[9px] text-slate-400 font-bold uppercase block">Titular de Cuenta</label>
              <input
                type="text"
                required
                value={newAccTitular}
                onChange={(e) => setNewAccTitular(e.target.value)}
                placeholder="Ej. Manuel Sanchez"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[9px] text-slate-400 font-bold uppercase block">CUIT / Identificador Titular</label>
              <input
                type="text"
                required
                value={newAccCuit}
                onChange={(e) => setNewAccCuit(e.target.value)}
                placeholder="Ej. 20-41559092-0"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer border border-slate-750"
              >
                <Plus className="h-4 w-4 text-emerald-400" />
                Agregar a la lista
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
