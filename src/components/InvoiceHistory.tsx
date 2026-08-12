import { Trash2, Clock, ArrowRight, MessageCircle } from "lucide-react";
import type { SavedInvoice } from "../types";

interface InvoiceHistoryProps {
  invoices: SavedInvoice[];
  onDeleteInvoice: (id: string) => void;
  onLoadInvoice: (invoice: SavedInvoice) => void;
  profile?: any;
}

export function InvoiceHistory({ invoices, onDeleteInvoice, onLoadInvoice, profile }: InvoiceHistoryProps) {
  const getSubtotal = (invoice: SavedInvoice) => {
    return invoice.items.reduce((acc, curr) => acc + Number(curr.price || 0), 0);
  };

  const handleWhatsAppShare = (invoice: SavedInvoice) => {
    const subtotal = getSubtotal(invoice);
    const financedTotal = subtotal * (1 + (invoice.interestRate || 0) / 100);
    const devPrice = invoice.isFinanced ? financedTotal : subtotal;

    let conceptsText = "";
    if (devPrice > 0) {
      conceptsText += `• Trabajos de Desarrollo: $${devPrice.toLocaleString("es-AR")} USD\n`;
    }
    if (invoice.includeAbono) {
      conceptsText += `• Abono de Mantenimiento: $${invoice.abonoPrice.toLocaleString("es-AR")} USD\n`;
    }

    let totalText = `$${invoice.totalDueToday.toLocaleString("es-AR")} USD`;
    if (invoice.exchangeRate > 0) {
      const totalArs = Math.round(invoice.totalDueToday * invoice.exchangeRate);
      totalText += ` (~$${totalArs.toLocaleString("es-AR")} ARS)`;
    }

    // Dynamic bank accounts
    let bankAccountsText = "";
    const accounts = profile?.payment_details?.bankAccounts || [];
    if (accounts.length > 0) {
      bankAccountsText = `*Datos de transferencia:*\n\n`;
      accounts.forEach((acc: any) => {
        bankAccountsText += `🏦 *${acc.title} (${acc.banco})*\n`;
        bankAccountsText += `Alias: \`${acc.alias}\` (Copiar)\n`;
        bankAccountsText += `CBU/CVU: \`${acc.cbu}\` (Copiar)\n`;
        bankAccountsText += `Titular: ${acc.titular} (CUIT: ${acc.cuit})\n\n`;
      });
    }

    const message = `*Detalle de Cobro - ${profile?.company_name || "Facturación"}*\n\n` +
      `Estimado/a *${invoice.clientName}*,\n` +
      `Te acerco el detalle de cobro de tu proyecto *${invoice.projectName}*.\n\n` +
      `*Recibo N°:* ${invoice.invoiceNumber}\n` +
      `*Fecha:* ${invoice.date}\n\n` +
      `*Conceptos:*\n${conceptsText}\n` +
      `*Total a Transferir:* ${totalText}\n\n` +
      bankAccountsText +
      `Por favor, una vez realizada la transferencia envíame el comprobante. ¡Muchas gracias!`;

    const encodedText = encodeURIComponent(message);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}`;
    window.open(whatsappUrl, "_blank");
  };

  return (
    <div className="w-full max-w-5xl space-y-6">
      {invoices.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 border-dashed rounded-3xl p-12 text-center space-y-3">
          <Clock className="h-10 w-10 text-slate-600 mx-auto" />
          <h3 className="text-white font-bold">No hay facturas guardadas</h3>
          <p className="text-slate-500 text-xs max-w-sm mx-auto">
            Cada vez que generes o imprimas una factura en el Facturador, se guardará una copia en este historial automáticamente.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-emerald-400" />
              Historial de Facturación
            </h2>
            <span className="text-[10px] bg-slate-950 px-2.5 py-1 rounded-md text-slate-400 font-bold uppercase tracking-wider">
              {invoices.length} {invoices.length === 1 ? "Factura" : "Facturas"}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 border-b border-slate-800 font-bold text-slate-400 uppercase tracking-wider text-[9px]">
                  <th className="p-4">Recibo</th>
                  <th className="p-4">Fecha</th>
                  <th className="p-4">Cliente / Proyecto</th>
                  <th className="p-4 text-right">Pago Único (Dev)</th>
                  <th className="p-4 text-right">Abono Mensual</th>
                  <th className="p-4 text-right">Total Facturado</th>
                  <th className="p-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {invoices.map((invoice) => {
                  const subtotal = getSubtotal(invoice);
                  const financedTotal = subtotal * (1 + (invoice.interestRate || 0) / 100);
                  const devPrice = invoice.isFinanced ? financedTotal : subtotal;
                  
                  return (
                    <tr key={invoice.id} className="hover:bg-slate-850/40 transition-colors">
                      <td className="p-4 font-mono font-bold text-white">{invoice.invoiceNumber}</td>
                      <td className="p-4 font-mono text-slate-400">{invoice.date}</td>
                      <td className="p-4">
                        <div className="font-bold text-slate-200">{invoice.clientName}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{invoice.projectName}</div>
                      </td>
                      <td className="p-4 text-right font-mono">
                        {devPrice > 0 ? (
                          <>
                            <div className="font-bold">${devPrice.toLocaleString("es-AR")} USD</div>
                            {invoice.exchangeRate > 0 && (
                              <div className="text-[9px] text-slate-500">~${Math.round(devPrice * invoice.exchangeRate).toLocaleString("es-AR")} ARS</div>
                            )}
                            {invoice.isFinanced && (
                              <span className="text-[8px] bg-slate-950 px-1 py-0.5 rounded text-amber-400/80 uppercase font-extrabold tracking-wider block mt-1 w-max ml-auto">Financiado</span>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-500 font-mono">-</span>
                        )}
                      </td>
                      <td className="p-4 text-right font-mono">
                        {invoice.includeAbono ? (
                          <>
                            <div className="font-bold">${invoice.abonoPrice.toLocaleString("es-AR")} USD</div>
                            {invoice.exchangeRate > 0 && (
                              <div className="text-[9px] text-slate-500">~${Math.round(invoice.abonoPrice * invoice.exchangeRate).toLocaleString("es-AR")} ARS</div>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-500 font-mono">-</span>
                        )}
                      </td>
                      <td className="p-4 text-right font-mono bg-slate-950/20">
                        <div className="font-black text-emerald-400">${invoice.totalDueToday.toLocaleString("es-AR")} USD</div>
                        {invoice.exchangeRate > 0 && (
                           <div className="text-[9px] text-emerald-500/80 font-bold">~${Math.round(invoice.totalDueToday * invoice.exchangeRate).toLocaleString("es-AR")} ARS</div>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleWhatsAppShare(invoice)}
                            className="p-2 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-550/10 rounded-lg cursor-pointer transition-all border border-emerald-500/10"
                            title="Compartir por WhatsApp"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onLoadInvoice(invoice)}
                            className="flex items-center gap-1 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white px-2.5 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all border border-emerald-500/20"
                            title="Recargar factura en el editor"
                          >
                            Recargar <ArrowRight className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => onDeleteInvoice(invoice.id)}
                            className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 rounded-lg cursor-pointer transition-colors"
                            title="Eliminar de historial"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
