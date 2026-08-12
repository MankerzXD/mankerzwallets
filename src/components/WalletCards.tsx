import { useState } from "react";
import { Copy, Check, Landmark, DollarSign } from "lucide-react";

export interface BankAccount {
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

interface AccountCardProps {
  type: "ARS" | "USD";
  title: string;
  titular: string;
  alias: string;
  cbu: string;
  cuit: string;
  banco: string;
  colorClass: string; // Tailwind gradient classes
}

export function AccountCard({
  type,
  title,
  titular,
  alias,
  cbu,
  cuit,
  banco,
  colorClass,
}: AccountCardProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div 
      className={`relative w-full max-w-sm aspect-[1.586/1] rounded-3xl p-6 bg-gradient-to-br ${colorClass} text-white shadow-xl border border-white/10 overflow-hidden flex flex-col justify-between group transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl hover:border-white/20`}
    >
      {/* Background Glow Effect */}
      <div className="absolute -right-16 -top-16 w-36 h-36 bg-white/10 rounded-full blur-2xl group-hover:bg-white/15 transition-all duration-500" />
      
      {/* Header */}
      <div className="flex justify-between items-start z-10">
        <div className="space-y-1">
          <span className="text-[10px] uppercase tracking-widest font-extrabold text-white/50">
            {type === "ARS" ? "Moneda Nacional" : "Moneda Extranjera"}
          </span>
          <h3 className="text-lg font-black tracking-tight">{title}</h3>
        </div>
        <div className="p-2 rounded-xl bg-white/10 backdrop-blur-xs">
          {type === "USD" ? (
            <DollarSign className="h-5 w-5 text-blue-300" />
          ) : (
            <Landmark className="h-5 w-5 text-emerald-300" />
          )}
        </div>
      </div>

      {/* Account Info (Alias & CBU) */}
      <div className="space-y-3.5 z-10 my-4">
        {/* Alias */}
        <div className="flex justify-between items-center">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-white/40 font-bold">Alias</p>
            <p className="text-sm font-mono font-semibold tracking-wide text-white/95">{alias}</p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(alias, "alias")}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/60 hover:text-white transition-colors cursor-pointer"
            title="Copiar Alias"
          >
            {copiedField === "alias" ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* CBU / CVU */}
        <div className="flex justify-between items-center">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-white/40 font-bold">CBU / CVU</p>
            <p className="text-sm font-mono tracking-wider text-white/95">{cbu}</p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(cbu, "cbu")}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/60 hover:text-white transition-colors cursor-pointer"
            title="Copiar CBU/CVU"
          >
            {copiedField === "cbu" ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-between items-end border-t border-white/10 pt-3 z-10">
        <div>
          <p className="text-[8px] uppercase tracking-wider text-white/35 font-bold">Titular / CUIT</p>
          <p className="text-[11px] font-bold text-white/80">{titular}</p>
          <p className="text-[9px] font-mono text-white/50">{cuit}</p>
        </div>
        <div className="text-right">
          <p className="text-[8px] uppercase tracking-wider text-white/35 font-bold">Proveedor</p>
          <p className="text-[11px] font-extrabold tracking-tight text-white/90">{banco}</p>
        </div>
      </div>
    </div>
  );
}

interface WalletCardsProps {
  accounts: BankAccount[];
}

export function WalletCards({ accounts }: WalletCardsProps) {
  if (!accounts || accounts.length === 0) {
    return (
      <div className="text-center p-8 bg-slate-900/30 border border-slate-850 rounded-3xl w-full max-w-md">
        <p className="text-sm text-slate-400">No tienes cuentas bancarias configuradas.</p>
        <p className="text-xs text-slate-500 mt-1">Configúralas en la sección de abajo.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl justify-items-center">
      {accounts.map((acc) => (
        <AccountCard
          key={acc.id}
          type={acc.type}
          title={acc.title}
          titular={acc.titular}
          alias={acc.alias}
          cbu={acc.cbu}
          cuit={acc.cuit}
          banco={acc.banco}
          colorClass={acc.colorClass}
        />
      ))}
    </div>
  );
}
