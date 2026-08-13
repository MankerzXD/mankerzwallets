import { useState, useEffect } from "react";
import type { ClientProject, SavedInvoice } from "./types";
import { ClientForm } from "./components/ClientForm";
import { ClientList } from "./components/ClientList";
import { InvoiceGenerator } from "./components/InvoiceGenerator";
import { WalletCards } from "./components/WalletCards";
import { InvoiceHistory } from "./components/InvoiceHistory";
import { Login } from "./components/Login";
import { ProfileConfig } from "./components/ProfileConfig";
import { SuperAdmin } from "./components/SuperAdmin";
import { supabase } from "./lib/supabaseClient";
import { Wallet, Users, FileText, ArrowUpRight, Clock, LogOut, ShieldCheck, Lock } from "lucide-react";

// Mapping helpers between database format and React state types
const mapClientFromDb = (dbClient: any): ClientProject => ({
  id: dbClient.id,
  clientName: dbClient.client_name,
  projectName: dbClient.project_name,
  demoUrl: dbClient.demo_url || "",
  prodUrl: dbClient.prod_url || "",
  devPrice: Number(dbClient.dev_price),
  abonoPrice: Number(dbClient.abono_price),
  status: dbClient.status,
  createdAt: new Date(dbClient.created_at).toLocaleDateString(),
});

const mapInvoiceFromDb = (dbInv: any): SavedInvoice => {
  const details = dbInv.details || {};
  return {
    id: dbInv.id,
    invoiceNumber: dbInv.invoice_number,
    clientName: details.clientName || "",
    projectName: details.projectName || "",
    demoUrl: details.demoUrl || "",
    prodUrl: details.prodUrl || "",
    date: new Date(dbInv.created_at).toLocaleDateString(),
    items: dbInv.items || [],
    includeAbono: details.includeAbono || false,
    abonoPrice: Number(details.abonoPrice || 0),
    abonoItems: details.abonoItems || [],
    isFinanced: details.isFinanced || false,
    installments: Number(details.installments || 1),
    interestRate: Number(details.interestRate || 0),
    currentInstallment: Number(details.currentInstallment || 1),
    exchangeRate: Number(details.exchangeRate || 1),
    totalDueToday: Number(dbInv.total),
    devDiscount: Number(details.devDiscount || 0),
    abonoDiscount: Number(details.abonoDiscount || 0),
  };
};

function App() {
  const [session, setSession] = useState<any>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [clients, setClients] = useState<ClientProject[]>([]);
  const [savedInvoices, setSavedInvoices] = useState<SavedInvoice[]>([]);
  const [activeTab, setActiveTab] = useState<"clients" | "invoice" | "wallet" | "history" | "admin">("clients");

  const [prefilledClient, setPrefilledClient] = useState<ClientProject | null>(null);
  const [prefilledInvoice, setPrefilledInvoice] = useState<SavedInvoice | null>(null);

  // Admin & Impersonation states
  const [sessionProfile, setSessionProfile] = useState<any>(null);
  const [impersonatedUserId, setImpersonatedUserId] = useState<string | null>(null);
  const [impersonatedCompanyName, setImpersonatedCompanyName] = useState<string>("");

  // Password Recovery states
  const [isRecoveringPassword, setIsRecoveringPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [loadingRecovery, setLoadingRecovery] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState<{ text: string; type: "error" | "success" } | null>(null);

  // 1. Manage Supabase Session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoadingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setLoadingSession(false);
      
      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveringPassword(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // 2. Fetch Session Profile on Login
  useEffect(() => {
    if (!session) {
      setSessionProfile(null);
      setProfile(null);
      setClients([]);
      setSavedInvoices([]);
      setImpersonatedUserId(null);
      setImpersonatedCompanyName("");
      return;
    }

    async function fetchSessionProfile() {
      try {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();

        if (profileData) {
          setSessionProfile(profileData);
          setProfile(profileData);
        }
      } catch (err) {
        console.error("Error al cargar perfil de sesión:", err);
      }
    }

    fetchSessionProfile();
  }, [session]);

  // 3. Fetch Data (Clients, Invoices & Workspace Profile) for active user/impersonated user
  useEffect(() => {
    if (!session) return;

    async function fetchWorkspaceData() {
      setLoadingData(true);
      try {
        const targetUserId = impersonatedUserId || session.user.id;

        // 1. Fetch workspace profile
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", targetUserId)
          .single();

        if (profileData) {
          setProfile(profileData);
        }

        // 2. Fetch clients
        const { data: clientsData, error: clientsError } = await supabase
          .from("clients")
          .select("*")
          .eq("user_id", targetUserId)
          .order("created_at", { ascending: false });

        if (clientsError) throw clientsError;
        setClients((clientsData || []).map(mapClientFromDb));

        // 3. Fetch invoices
        const { data: invoicesData, error: invoicesError } = await supabase
          .from("invoices")
          .select("*")
          .eq("user_id", targetUserId)
          .order("created_at", { ascending: false });

        if (invoicesError) throw invoicesError;
        setSavedInvoices((invoicesData || []).map(mapInvoiceFromDb));
      } catch (err) {
        console.error("Error al cargar datos del workspace:", err);
      } finally {
        setLoadingData(false);
      }
    }

    fetchWorkspaceData();
  }, [session, impersonatedUserId]);

  const handleAddClient = async (newClient: ClientProject) => {
    if (!session) return;

    const targetUserId = impersonatedUserId || session.user.id;

    const dbClient = {
      user_id: targetUserId,
      client_name: newClient.clientName,
      project_name: newClient.projectName,
      demo_url: newClient.demoUrl || "",
      prod_url: newClient.prodUrl || "",
      dev_price: newClient.devPrice,
      abono_price: newClient.abonoPrice,
      status: newClient.status,
    };

    try {
      const { data, error } = await supabase
        .from("clients")
        .insert([dbClient])
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setClients((prev) => [mapClientFromDb(data), ...prev]);
      }
    } catch (err) {
      console.error("Error al guardar cliente:", err);
      alert("No se pudo agregar el cliente.");
    }
  };

  const handleDeleteClient = async (id: string) => {
    try {
      const { error } = await supabase
        .from("clients")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setClients((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      console.error("Error al eliminar cliente:", err);
      alert("No se pudo eliminar el cliente.");
    }
  };

  const handleUpdateStatus = async (id: string, status: ClientProject["status"]) => {
    try {
      const { error } = await supabase
        .from("clients")
        .update({ status })
        .eq("id", id);

      if (error) throw error;

      setClients((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c))
      );
    } catch (err) {
      console.error("Error al actualizar estado del cliente:", err);
      alert("No se pudo actualizar el estado.");
    }
  };

  const handleGenerateInvoice = (client: ClientProject) => {
    setPrefilledInvoice(null);
    setPrefilledClient(client);
    setActiveTab("invoice");
  };

  const handleSaveInvoice = async (invoiceData: Omit<SavedInvoice, "id">) => {
    if (!session) return;

    const client = clients.find((c) => c.clientName === invoiceData.clientName);
    const clientId = client?.id;

    // Check if we already have an invoice with this invoice number to perform update
    const existingInvoice = savedInvoices.find(
      (inv) => inv.invoiceNumber === invoiceData.invoiceNumber
    );

    const targetUserId = impersonatedUserId || session.user.id;

    const dbPayload = {
      user_id: targetUserId,
      client_id: clientId || null,
      invoice_number: invoiceData.invoiceNumber,
      total: invoiceData.totalDueToday,
      items: invoiceData.items,
      details: {
        clientName: invoiceData.clientName,
        projectName: invoiceData.projectName,
        demoUrl: invoiceData.demoUrl || "",
        prodUrl: invoiceData.prodUrl || "",
        includeAbono: invoiceData.includeAbono,
        abonoPrice: invoiceData.abonoPrice,
        abonoItems: invoiceData.abonoItems,
        isFinanced: invoiceData.isFinanced,
        installments: invoiceData.installments,
        interestRate: invoiceData.interestRate,
        currentInstallment: invoiceData.currentInstallment,
        exchangeRate: invoiceData.exchangeRate,
        devDiscount: invoiceData.devDiscount || 0,
        abonoDiscount: invoiceData.abonoDiscount || 0,
      },
    };

    try {
      let resultData: any;

      // If invoice exists with a proper UUID, update. Otherwise, insert.
      const isNew = !existingInvoice || existingInvoice.id.length < 15;

      if (isNew) {
        const { data, error } = await supabase
          .from("invoices")
          .insert([dbPayload])
          .select()
          .single();

        if (error) throw error;
        resultData = data;
      } else {
        const { data, error } = await supabase
          .from("invoices")
          .update(dbPayload)
          .eq("id", existingInvoice.id)
          .select()
          .single();

        if (error) throw error;
        resultData = data;
      }

      if (resultData) {
        const mapped = mapInvoiceFromDb(resultData);
        setSavedInvoices((prev) => {
          const existsIdx = prev.findIndex((inv) => inv.invoiceNumber === mapped.invoiceNumber);
          if (existsIdx > -1) {
            const updated = [...prev];
            updated[existsIdx] = mapped;
            return updated;
          } else {
            return [mapped, ...prev];
          }
        });
      }
    } catch (err) {
      console.error("Error al guardar factura:", err);
      alert("No se pudo guardar la factura.");
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    try {
      const { error } = await supabase
        .from("invoices")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setSavedInvoices((prev) => prev.filter((inv) => inv.id !== id));
    } catch (err) {
      console.error("Error al borrar factura:", err);
      alert("No se pudo eliminar la factura.");
    }
  };

  const handleLoadInvoice = (invoice: SavedInvoice) => {
    setPrefilledClient(null);
    setPrefilledInvoice(invoice);
    setActiveTab("invoice");
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim()) return;
    setLoadingRecovery(true);
    setRecoveryMessage(null);

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword.trim() });
      if (error) throw error;
      setRecoveryMessage({ text: "¡Contraseña actualizada con éxito! Redirigiendo...", type: "success" });
      setTimeout(() => {
        setIsRecoveringPassword(false);
        setNewPassword("");
        setRecoveryMessage(null);
      }, 2000);
    } catch (err: any) {
      console.error(err);
      setRecoveryMessage({ text: err.message || "Error al actualizar la contraseña.", type: "error" });
    } finally {
      setLoadingRecovery(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (isRecoveringPassword) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center font-sans p-4 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-emerald-500/10 rounded-full filter blur-[80px] animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-500/10 rounded-full filter blur-[90px] animate-pulse delay-700"></div>

        <div className="w-full max-w-md bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-8 shadow-2xl relative z-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex p-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Lock className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-white tracking-tight">Restablecer Contraseña</h1>
              <p className="text-xs text-slate-450">Ingresá tu nueva contraseña para actualizar las credenciales de acceso.</p>
            </div>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Nueva Contraseña</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Ingresá al menos 6 caracteres"
                className="w-full bg-slate-950/80 border border-slate-850 rounded-2xl px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                disabled={loadingRecovery}
              />
            </div>

            {recoveryMessage && (
              <div className={`border rounded-2xl p-3 flex items-start gap-2.5 text-xs ${recoveryMessage.type === "error" ? "bg-rose-500/10 border-rose-500/20 text-rose-400" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"}`}>
                <div>{recoveryMessage.text}</div>
              </div>
            )}

            <button
              type="submit"
              disabled={loadingRecovery}
              className="w-full bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold h-12 rounded-2xl transition-all shadow-lg shadow-emerald-500/10 cursor-pointer text-sm flex items-center justify-center gap-2"
            >
              {loadingRecovery ? "Actualizando..." : "Actualizar Contraseña"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center font-sans">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full mb-3"></div>
        <p className="text-sm text-slate-400">Verificando sesión...</p>
      </div>
    );
  }

  if (!session) {
    return <Login onLoginSuccess={() => {}} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased">
      {impersonatedUserId && (
        <div className="bg-amber-500 text-slate-950 font-bold px-4 py-2 text-center text-xs flex items-center justify-center gap-2 no-print">
          <span>⚠️ Estás viendo el panel en modo espejo de: <strong>{impersonatedCompanyName}</strong> (ID: {impersonatedUserId})</span>
          <button
            onClick={() => {
              setImpersonatedUserId(null);
              setImpersonatedCompanyName("");
              setActiveTab("admin");
            }}
            className="ml-3 px-2 py-1 bg-slate-900 text-white rounded-md text-[10px] uppercase tracking-wide hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Salir Modo Espejo
          </button>
        </div>
      )}
      {/* Custom Global Styles for Printing */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
          .invoice-container {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
            min-height: auto !important;
          }
        }
      `}</style>

      {/* Header (Hidden on print) */}
      <header className="border-b border-slate-900 bg-slate-950/85 backdrop-blur sticky top-0 z-40 no-print">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Wallet className="h-4.5 w-4.5" />
            </div>
            <span className="font-black text-sm tracking-tight text-white">
              {profile?.company_name ? `${profile.company_name} Admin` : "MankerzWallet"}
            </span>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setActiveTab("clients")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "clients"
                  ? "bg-slate-900 text-white border border-slate-800"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Users className="h-4 w-4" /> Clientes
            </button>
            <button
              onClick={() => setActiveTab("invoice")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "invoice"
                  ? "bg-slate-900 text-white border border-slate-800"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <FileText className="h-4 w-4" /> Facturador
            </button>
            <button
              onClick={() => setActiveTab("wallet")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "wallet"
                  ? "bg-slate-900 text-white border border-slate-800"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Wallet className="h-4 w-4" /> Cuentas
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "history"
                  ? "bg-slate-900 text-white border border-slate-800"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Clock className="h-4 w-4" /> Historial
            </button>
            {sessionProfile?.is_admin && (
              <button
                onClick={() => setActiveTab("admin")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "admin"
                    ? "bg-slate-900 text-white border border-slate-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <ShieldCheck className="h-4 w-4" /> Admin
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="https://mankerz.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-slate-200 transition-colors"
            >
              mankerz.xyz <ArrowUpRight className="h-3 w-3" />
            </a>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-bold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Salir
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 container mx-auto px-4 py-8 flex flex-col items-center">
        {loadingData ? (
          <div className="w-full text-center py-20">
            <div className="animate-spin inline-block w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full mb-3"></div>
            <p className="text-sm text-slate-400">Sincronizando datos de la nube...</p>
          </div>
        ) : (
          <>
            {activeTab === "clients" && (
              <div className="w-full max-w-6xl space-y-8 no-print">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-black text-white">Panel de Clientes y Licencias</h2>
                  <p className="text-sm text-slate-400">
                    Administrá los accesos, los montos de abonos y gatillá acciones de cobro o suspensión.
                  </p>
                </div>

                <div className="flex flex-col md:flex-row gap-8 items-start justify-center">
                  <ClientForm onAddClient={handleAddClient} />
                  <ClientList
                    clients={clients}
                    onDeleteClient={handleDeleteClient}
                    onUpdateStatus={handleUpdateStatus}
                    onGenerateInvoice={handleGenerateInvoice}
                  />
                </div>
              </div>
            )}

            {activeTab === "invoice" && (
              <div className="w-full flex flex-col items-center space-y-8">
                <div className="text-center space-y-2 no-print">
                  <h2 className="text-2xl font-black text-white">Generador de Facturas y Recibos</h2>
                  <p className="text-sm text-slate-400">
                    Armá el detalle de los trabajos de desarrollo, sumá el abono y exportalo en PDF limpio.
                  </p>
                </div>

                <InvoiceGenerator
                  clients={clients}
                  prefilledClient={prefilledClient}
                  prefilledInvoice={prefilledInvoice}
                  onClearPrefill={() => {
                    setPrefilledClient(null);
                    setPrefilledInvoice(null);
                  }}
                  onSaveInvoice={handleSaveInvoice}
                  profile={profile}
                />
              </div>
            )}

            {activeTab === "wallet" && (
              <div className="w-full max-w-4xl space-y-8 no-print flex flex-col items-center">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-black text-white">Cuentas Bancarias de Cobro</h2>
                  <p className="text-sm text-slate-400">
                    Visualizá y configurá tus datos para transferencias en Pesos y Dólares.
                  </p>
                </div>

                <div className="flex justify-center w-full">
                  <WalletCards accounts={profile?.payment_details?.bankAccounts || []} />
                </div>

                <div className="border-t border-slate-900 pt-8 w-full flex justify-center">
                  <ProfileConfig
                    userId={session.user.id}
                    onProfileUpdated={(updatedProfile) => setProfile(updatedProfile)}
                  />
                </div>
              </div>
            )}

            {activeTab === "history" && (
              <div className="w-full max-w-5xl space-y-8 no-print flex flex-col items-center">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-black text-white">Historial de Facturas Emitidas</h2>
                  <p className="text-sm text-slate-400">
                    Consultá los montos históricos facturados y recargá recibos previos.
                  </p>
                </div>

                <InvoiceHistory
                  invoices={savedInvoices}
                  onDeleteInvoice={handleDeleteInvoice}
                  onLoadInvoice={handleLoadInvoice}
                  profile={profile}
                />
              </div>
            )}

            {activeTab === "admin" && sessionProfile?.is_admin && (
              <SuperAdmin
                onImpersonate={(userId, companyName) => {
                  setImpersonatedUserId(userId);
                  setImpersonatedCompanyName(companyName);
                  setActiveTab("clients");
                }}
                impersonatedUserId={impersonatedUserId}
                onStopImpersonating={() => {
                  setImpersonatedUserId(null);
                  setImpersonatedCompanyName("");
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Footer (Hidden on print) */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-500 no-print">
        © 2026 {profile?.company_name || "MankerzCo"} • mankerz.xyz
      </footer>
    </div>
  );
}

export default App;
