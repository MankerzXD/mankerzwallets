import { Trash2, HelpCircle, FileText, Globe, FlaskConical } from "lucide-react";
import type { ClientProject } from "../types";

interface ClientListProps {
  clients: ClientProject[];
  onDeleteClient: (id: string) => void;
  onUpdateStatus: (id: string, status: ClientProject["status"]) => void;
  onGenerateInvoice: (client: ClientProject) => void;
}

export function ClientList({
  clients,
  onDeleteClient,
  onUpdateStatus,
  onGenerateInvoice,
}: ClientListProps) {
  const getStatusBadge = (status: ClientProject["status"]) => {
    switch (status) {
      case "active":
        return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Activo</span>;
      case "warning":
        return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/25 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Advertido</span>;
      case "suspended":
        return <span className="bg-rose-500/10 text-rose-400 border border-rose-500/25 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Suspendido</span>;
      case "redirect":
        return <span className="bg-purple-500/10 text-purple-400 border border-purple-500/25 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Redirigido</span>;
      default:
        return null;
    }
  };

  return (
    <div className="w-full flex-1 space-y-4">
      {clients.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 border-dashed rounded-3xl p-12 text-center space-y-3 w-full">
          <HelpCircle className="h-10 w-10 text-slate-600 mx-auto" />
          <h3 className="text-white font-bold">No tenés clientes registrados</h3>
          <p className="text-slate-500 text-xs max-w-sm mx-auto">
            Utilizá el formulario de la izquierda para agregar tus primeros clientes y administrar sus pagos y estados de licencia.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4 w-full">
          {clients.map((client) => (
            <div 
              key={client.id}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center hover:border-slate-700/60 transition-all duration-300 shadow-md group w-full"
            >
              {/* Left Column: Name, project name, active status & url links */}
              <div className="flex-1 space-y-2 w-full lg:w-auto">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-base font-black text-white tracking-tight">{client.clientName}</h3>
                  {getStatusBadge(client.status)}
                </div>
                
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="text-slate-400 font-mono bg-slate-950/50 border border-slate-850 px-2 py-0.5 rounded-md">
                    {client.projectName}
                  </span>
                  
                  {client.demoUrl && (
                    <a 
                      href={client.demoUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[10px] font-extrabold text-amber-400 hover:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md transition-all cursor-pointer"
                      title="Ver Demo Staging"
                    >
                      <FlaskConical className="h-3 w-3" /> Demo
                    </a>
                  )}
                  {client.prodUrl && (
                    <a 
                      href={client.prodUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md transition-all cursor-pointer"
                      title="Ver Sitio Web Producción"
                    >
                      <Globe className="h-3 w-3" /> Web
                    </a>
                  )}
                </div>
              </div>



              {/* Right Column: License drop-down and primary actions */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3.5 w-full lg:w-auto min-w-[210px]">
                <div className="w-full sm:flex-1 lg:flex-none">
                  <select
                    value={client.status}
                    onChange={(e) => onUpdateStatus(client.id, e.target.value as ClientProject["status"])}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-300 focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                  >
                    <option value="active">🟢 Licencia: Activa</option>
                    <option value="warning">🟡 Licencia: Advertido</option>
                    <option value="suspended">🔴 Licencia: Suspendida</option>
                    <option value="redirect">🟣 Licencia: Redirigida</option>
                  </select>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => onGenerateInvoice(client)}
                    className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-bold cursor-pointer transition-colors"
                  >
                    <FileText className="h-4 w-4" /> Generar Factura
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteClient(client.id)}
                    className="p-2 text-slate-500 hover:text-rose-400 rounded-xl hover:bg-rose-500/5 transition-all cursor-pointer"
                    title="Eliminar Cliente"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}
