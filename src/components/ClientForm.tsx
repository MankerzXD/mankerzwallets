import { useState } from "react";
import { Plus } from "lucide-react";
import type { ClientProject } from "../types";


interface ClientFormProps {
  onAddClient: (client: ClientProject) => void;
}

export function ClientForm({ onAddClient }: ClientFormProps) {
  const [clientName, setClientName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [prodUrl, setProdUrl] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !projectName) return;

    const newClient: ClientProject = {
      id: Math.random().toString(36).substring(2, 9),
      clientName: clientName.trim(),
      projectName: projectName.trim(),
      demoUrl: demoUrl.trim(),
      prodUrl: prodUrl.trim(),
      devPrice: 0,
      abonoPrice: 65, // default abono
      status: "active",
      createdAt: new Date().toLocaleDateString("es-AR"),
    };

    onAddClient(newClient);
    
    // Reset Form
    setClientName("");
    setProjectName("");
    setDemoUrl("");
    setProdUrl("");
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md">
      <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
        <Plus className="h-5 w-5 text-emerald-400" />
        Agregar Cliente
      </h2>
      <p className="text-slate-400 text-xs mb-5">Ingresá los datos de tu nuevo proyecto para administrarlo.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="clientName" className="text-xs text-slate-400 font-bold uppercase tracking-wider">Nombre del Cliente</label>
          <input
            id="clientName"
            type="text"
            required
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Ej: Sergio, Juan"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="projectName" className="text-xs text-slate-400 font-bold uppercase tracking-wider">Nombre del Proyecto</label>
          <input
            id="projectName"
            type="text"
            required
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Ej: MiNave, E-Commerce"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="demoUrl" className="text-xs text-slate-400 font-bold uppercase tracking-wider">Link Demo (Staging)</label>
          <input
            id="demoUrl"
            type="url"
            value={demoUrl}
            onChange={(e) => setDemoUrl(e.target.value)}
            placeholder="Ej: https://staging.minave.com.ar"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prodUrl" className="text-xs text-slate-400 font-bold uppercase tracking-wider">Link Finalizado (Producción)</label>
          <input
            id="prodUrl"
            type="url"
            value={prodUrl}
            onChange={(e) => setProdUrl(e.target.value)}
            placeholder="Ej: https://minave.com.ar"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <button
          type="submit"
          className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md shadow-emerald-500/10 text-sm mt-2"
        >
          Guardar Cliente
        </button>
      </form>
    </div>
  );
}
