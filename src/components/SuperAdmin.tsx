import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { Users, FileText, Landmark, Eye, ShieldCheck, Search, AlertCircle, TrendingUp } from "lucide-react";

interface SuperAdminProps {
  onImpersonate: (userId: string, companyName: string) => void;
  impersonatedUserId: string | null;
  onStopImpersonating: () => void;
}

interface UserDetail {
  id: string;
  email: string;
  companyName: string;
  taxId: string;
  isAdmin: boolean;
  clientsCount: number;
  invoicesCount: number;
  totalInvoiced: number;
}

export function SuperAdmin({ onImpersonate, impersonatedUserId, onStopImpersonating }: SuperAdminProps) {
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAllData() {
      setLoading(true);
      setError(null);
      try {
        // Fetch all profiles
        const { data: profilesData, error: profilesError } = await supabase
          .from("profiles")
          .select("*");

        if (profilesError) throw profilesError;

        // Fetch all clients
        const { data: clientsData, error: clientsError } = await supabase
          .from("clients")
          .select("*");

        if (clientsError) throw clientsError;

        // Fetch all invoices
        const { data: invoicesData, error: invoicesError } = await supabase
          .from("invoices")
          .select("*");

        if (invoicesError) throw invoicesError;

        setProfiles(profilesData || []);
        setClients(clientsData || []);
        setInvoices(invoicesData || []);
      } catch (err: any) {
        console.error("Error al cargar datos en SuperAdmin:", err);
        setError("No se pudieron cargar los datos globales. Asegúrate de ejecutar el script SQL actualizado en tu editor de Supabase.");
      } finally {
        setLoading(false);
      }
    }

    fetchAllData();
  }, []);

  // Process data to get per-user details
  const usersList: UserDetail[] = profiles.map((p) => {
    const userClients = clients.filter((c) => c.user_id === p.id);
    const userInvoices = invoices.filter((i) => i.user_id === p.id);
    const totalInvoiced = userInvoices.reduce((acc, curr) => acc + Number(curr.total || 0), 0);

    return {
      id: p.id,
      email: p.email || "Sin email registrado",
      companyName: p.company_name || "Sin nombre",
      taxId: p.tax_id || "",
      isAdmin: p.is_admin || false,
      clientsCount: userClients.length,
      invoicesCount: userInvoices.length,
      totalInvoiced,
    };
  });

  // Global calculations
  const totalUsers = usersList.filter(u => !u.isAdmin).length;
  const totalClients = clients.length;
  const totalInvoices = invoices.length;
  const totalRevenue = invoices.reduce((acc, curr) => acc + Number(curr.total || 0), 0);

  // Filter users list based on search query
  const filteredUsers = usersList.filter(
    (u) =>
      u.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="w-full text-center py-20">
        <div className="animate-spin inline-block w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full mb-3"></div>
        <p className="text-sm text-slate-400">Cargando métricas globales de la plataforma...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl space-y-8 no-print">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-900 pb-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-emerald-450" /> Consola del Super Administrador
          </h2>
          <p className="text-sm text-slate-400">
            Vista global de facturación, usuarios registrados e impersonación para soporte técnico.
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl p-4 flex items-start gap-3 text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block">Acceso denegado o error de esquema:</strong>
            {error}
          </div>
        </div>
      )}

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Usuarios Desarrolladores</span>
            <Users className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-white">{totalUsers}</p>
          <span className="text-[10px] text-slate-500">Excluye cuentas de administrador</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Clientes Totales</span>
            <Landmark className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-white">{totalClients}</p>
          <span className="text-[10px] text-slate-500">En todas las carteras de desarrolladores</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Facturas Generadas</span>
            <FileText className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-white">{totalInvoices}</p>
          <span className="text-[10px] text-slate-500">Emitidas históricamente</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Facturación Consolidada</span>
            <TrendingUp className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-emerald-400 font-mono">
            ${totalRevenue.toLocaleString("es-AR", { minimumFractionDigits: 0 })} USD
          </p>
          <span className="text-[10px] text-slate-500">Total transaccionado en la plataforma</span>
        </div>
      </div>

      {/* Users management list */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h3 className="text-base font-black text-white">Listado de Desarrolladores y Rendimiento</h3>
          
          {/* Search bar */}
          <div className="relative w-full sm:w-72">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              placeholder="Buscar por negocio o email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-350 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-800/80 rounded-2xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-bold">
                <th className="p-4">Negocio / Programador</th>
                <th className="p-4">Email</th>
                <th className="p-4 text-center">Clientes</th>
                <th className="p-4 text-center">Facturas</th>
                <th className="p-4 text-right">Facturación</th>
                <th className="p-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500 italic">
                    No se encontraron usuarios registrados
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className={`hover:bg-slate-950/30 transition-colors ${user.isAdmin ? 'bg-emerald-500/5' : ''}`}>
                    <td className="p-4 font-bold text-white flex items-center gap-1.5">
                      {user.companyName}
                      {user.isAdmin && (
                        <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[9px] px-1.5 py-0.5 rounded-md font-extrabold uppercase">
                          Admin
                        </span>
                      )}
                    </td>
                    <td className="p-4 font-mono text-slate-400">{user.email}</td>
                    <td className="p-4 text-center font-bold text-slate-200">{user.clientsCount}</td>
                    <td className="p-4 text-center font-bold text-slate-200">{user.invoicesCount}</td>
                    <td className="p-4 text-right font-mono font-bold text-emerald-450">
                      ${user.totalInvoiced.toLocaleString("es-AR", { minimumFractionDigits: 2 })} USD
                    </td>
                    <td className="p-4 text-center">
                      {user.isAdmin ? (
                        <span className="text-[10px] text-slate-500 italic">Sin acciones</span>
                      ) : (
                        <div className="flex justify-center gap-2">
                          {impersonatedUserId === user.id ? (
                            <button
                              type="button"
                              onClick={onStopImpersonating}
                              className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold text-[10px] cursor-pointer transition-colors"
                            >
                              Salir Espejo
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onImpersonate(user.id, user.companyName)}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-705 text-slate-100 border border-slate-700 hover:border-slate-600 rounded-lg font-bold text-[10px] cursor-pointer transition-colors"
                            >
                              <Eye className="h-3 w-3" /> Modo Espejo
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
