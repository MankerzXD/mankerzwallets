import { useState, useEffect } from "react";
import { Plus, Trash2, Printer, Landmark, Info, MessageCircle, Mail } from "lucide-react";
import { supabase } from "../lib/supabaseClient";

import type { InvoiceItem, ClientProject, SavedInvoice } from "../types";

interface InvoiceGeneratorProps {
  clients: ClientProject[];
  prefilledClient?: ClientProject | null;
  prefilledInvoice?: SavedInvoice | null;
  onClearPrefill?: () => void;
  onSaveInvoice: (invoice: Omit<SavedInvoice, "id">) => void;
  profile?: any;
}

export function InvoiceGenerator({ clients, prefilledClient, prefilledInvoice, onClearPrefill, onSaveInvoice, profile }: InvoiceGeneratorProps) {
  const [clientName, setClientName] = useState(prefilledClient ? prefilledClient.clientName : "");
  const [projectName, setProjectName] = useState(prefilledClient ? prefilledClient.projectName : "");
  const [demoUrl, setDemoUrl] = useState(prefilledClient ? prefilledClient.demoUrl || "" : "");
  const [prodUrl, setProdUrl] = useState(prefilledClient ? prefilledClient.prodUrl || "" : "");
  const [invoiceNumber, setInvoiceNumber] = useState(() => {
    const lastNum = localStorage.getItem("mankerz_last_invoice_num");
    const nextNum = lastNum ? Number(lastNum) + 1 : 1;
    const year = new Date().getFullYear();
    return `MN-${year}-${String(nextNum).padStart(3, "0")}`;
  });
  const [invoiceDate, setInvoiceDate] = useState(new Date().toLocaleDateString("es-AR"));
  
  const [items, setItems] = useState<InvoiceItem[]>(() => {
    if (prefilledClient) {
      return [
        {
          id: "1",
          description: `Desarrollo y puesta a punto de la plataforma ${prefilledClient.projectName}`,
          price: prefilledClient.devPrice,
        },
      ];
    }
    return [
      { id: "1", description: "Puesta a punto y estabilización de código", price: 450 },
      { id: "2", description: "Módulo Marketplace y filtros avanzados", price: 450 },
    ];
  });

  const [includeAbono, setIncludeAbono] = useState(true);
  const [abonoPrice, setAbonoPrice] = useState(prefilledClient ? prefilledClient.abonoPrice : 65);
  const [abonoItems, setAbonoItems] = useState<string[]>(["Soporte Mensual", "Hosting y Dominio", "Mantenimiento Técnico"]);
  const [isFinanced, setIsFinanced] = useState(false);
  const [installments, setInstallments] = useState(3);
  const [interestRate, setInterestRate] = useState(0);
  const [currentInstallment, setCurrentInstallment] = useState(1);
  const [exchangeRate, setExchangeRate] = useState(1300);

  // Discount states
  const [devDiscount, setDevDiscount] = useState(0);
  const [abonoDiscount, setAbonoDiscount] = useState(0);

  // Email modal states
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [emailSendStatus, setEmailSendStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [emailErrorMessage, setEmailErrorMessage] = useState("");

  // Sync if prefilledClient changes
  useEffect(() => {
    if (prefilledClient) {
      setClientName(prefilledClient.clientName);
      setProjectName(prefilledClient.projectName);
      setDemoUrl(prefilledClient.demoUrl || "");
      setProdUrl(prefilledClient.prodUrl || "");
      setAbonoPrice(prefilledClient.abonoPrice);
      setDevDiscount(0);
      setAbonoDiscount(0);
      setItems([
        {
          id: "1",
          description: `Desarrollo y puesta a punto de la plataforma ${prefilledClient.projectName}`,
          price: prefilledClient.devPrice,
        },
      ]);
    }
  }, [prefilledClient]);

  // Sync if prefilledInvoice changes
  useEffect(() => {
    if (prefilledInvoice) {
      setClientName(prefilledInvoice.clientName);
      setProjectName(prefilledInvoice.projectName);
      setDemoUrl(prefilledInvoice.demoUrl || "");
      setProdUrl(prefilledInvoice.prodUrl || "");
      setInvoiceNumber(prefilledInvoice.invoiceNumber);
      setInvoiceDate(prefilledInvoice.date);
      setItems(prefilledInvoice.items);
      setIncludeAbono(prefilledInvoice.includeAbono);
      setAbonoPrice(prefilledInvoice.abonoPrice);
      setAbonoItems(prefilledInvoice.abonoItems || []);
      setIsFinanced(prefilledInvoice.isFinanced);
      setInstallments(prefilledInvoice.installments);
      setInterestRate(prefilledInvoice.interestRate);
      setCurrentInstallment(prefilledInvoice.currentInstallment);
      setExchangeRate(prefilledInvoice.exchangeRate);
      setDevDiscount(prefilledInvoice.devDiscount || 0);
      setAbonoDiscount(prefilledInvoice.abonoDiscount || 0);
    }
  }, [prefilledInvoice]);

  const handleSelectClient = (clientId: string) => {
    const selected = clients.find((c) => c.id === clientId);
    if (selected) {
      setClientName(selected.clientName);
      setProjectName(selected.projectName);
      setDemoUrl(selected.demoUrl || "");
      setProdUrl(selected.prodUrl || "");
      setAbonoPrice(selected.abonoPrice);
      setDevDiscount(0);
      setAbonoDiscount(0);
      setItems([
        {
          id: "1",
          description: `Desarrollo y puesta a punto de la plataforma ${selected.projectName}`,
          price: selected.devPrice,
        },
      ]);
    }
  };

  const handleAddItem = () => {
    setItems([
      ...items,
      { id: Math.random().toString(36).substring(2, 9), description: "", price: 0 },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const handleItemChange = (id: string, field: "description" | "price", value: string | number) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          return { ...item, [field]: value };
        }
        return item;
      })
    );
  };

  const handleAddAbonoItem = () => {
    setAbonoItems([...abonoItems, ""]);
  };

  const handleRemoveAbonoItem = (index: number) => {
    setAbonoItems(abonoItems.filter((_, i) => i !== index));
  };

  const handleAbonoItemChange = (index: number, value: string) => {
    setAbonoItems(abonoItems.map((item, i) => (i === index ? value : item)));
  };

  const subtotal = items.reduce((acc, curr) => acc + Number(curr.price || 0), 0);
  
  const devDiscountAmount = subtotal * (Number(devDiscount || 0) / 100);
  const discountedSubtotal = subtotal - devDiscountAmount;

  const interestMultiplier = 1 + Number(interestRate || 0) / 100;
  const financedTotal = discountedSubtotal * interestMultiplier;
  const installmentValue = installments > 0 ? financedTotal / installments : 0;
  
  const developmentDueToday = isFinanced ? installmentValue : discountedSubtotal;
  
  const rawAbono = includeAbono ? Number(abonoPrice || 0) : 0;
  const abonoDiscountAmount = rawAbono * (Number(abonoDiscount || 0) / 100);
  const abonoDueToday = rawAbono - abonoDiscountAmount;

  const totalDueToday = developmentDueToday + abonoDueToday;

  const handleInstallmentsChange = (count: number) => {
    setInstallments(count);
    if (count === 2 || count === 3) {
      setInterestRate(0);
    } else if (count === 6) {
      setInterestRate(10);
    } else if (count === 12) {
      setInterestRate(20);
    }
  };

  const handlePrint = () => {
    onSaveInvoice({
      invoiceNumber,
      clientName,
      projectName,
      demoUrl,
      prodUrl,
      date: invoiceDate,
      items,
      includeAbono,
      abonoPrice,
      abonoItems,
      isFinanced,
      installments,
      interestRate,
      currentInstallment,
      exchangeRate,
      totalDueToday,
      devDiscount,
      abonoDiscount,
    });

    window.print();
    // Increment the invoice number index after printing
    const parts = invoiceNumber.split("-");
    if (parts.length === 3) {
      const currentNum = Number(parts[2]);
      localStorage.setItem("mankerz_last_invoice_num", String(currentNum));
      
      const nextNum = currentNum + 1;
      const year = new Date().getFullYear();
      setInvoiceNumber(`MN-${year}-${String(nextNum).padStart(3, "0")}`);
    }
  };

  const handleWhatsAppShare = () => {
    let conceptsText = "";
    if (developmentDueToday > 0) {
      conceptsText += `• Trabajos de Desarrollo: $${developmentDueToday.toLocaleString("es-AR")} USD${devDiscount > 0 ? ` (Incluye ${devDiscount}% desc.)` : ""}\n`;
    }
    if (includeAbono && abonoDueToday > 0) {
      conceptsText += `• Abono de Mantenimiento: $${abonoDueToday.toLocaleString("es-AR")} USD${abonoDiscount > 0 ? ` (Incluye ${abonoDiscount}% desc.)` : ""}\n`;
    }

    let totalText = `$${totalDueToday.toLocaleString("es-AR")} USD`;
    if (exchangeRate > 0) {
      const totalArs = Math.round(totalDueToday * exchangeRate);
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
      `Estimado/a *${clientName || "Cliente"}*,\n` +
      `Te acerco el detalle de cobro de tu proyecto *${projectName || "Desarrollo"}*.\n\n` +
      `*Recibo N°:* ${invoiceNumber}\n` +
      `*Fecha:* ${invoiceDate}\n\n` +
      `*Conceptos:*\n${conceptsText}\n` +
      `*Total a Transferir:* ${totalText}\n\n` +
      bankAccountsText +
      `Por favor, una vez realizada la transferencia envíame el comprobante. ¡Muchas gracias!`;

    const encodedText = encodeURIComponent(message);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}`;
    window.open(whatsappUrl, "_blank");

    // Automatically trigger saving when sharing
    onSaveInvoice({
      invoiceNumber,
      clientName,
      projectName,
      demoUrl,
      prodUrl,
      date: invoiceDate,
      items,
      includeAbono,
      abonoPrice,
      abonoItems,
      isFinanced,
      installments,
      interestRate,
      currentInstallment,
      exchangeRate,
      totalDueToday,
      devDiscount,
      abonoDiscount,
    });
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail.trim()) return;

    setEmailSendStatus("loading");
    setEmailErrorMessage("");

    try {
      const sessionData = await supabase.auth.getSession();
      const token = sessionData.data.session?.access_token;
      
      if (!token) {
        throw new Error("No se encontró una sesión activa de Supabase. Iniciá sesión e intentá de nuevo.");
      }

      const res = await fetch("/api/send-invoice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          toEmail: recipientEmail.trim(),
          invoice: {
            invoiceNumber,
            clientName,
            projectName,
            demoUrl,
            prodUrl,
            date: invoiceDate,
            items,
            includeAbono,
            abonoPrice,
            abonoItems,
            isFinanced,
            installments,
            interestRate,
            currentInstallment,
            exchangeRate,
            totalDueToday,
            devDiscount,
            abonoDiscount,
          },
          profile
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al enviar correo.");
      }

      setEmailSendStatus("success");
      
      onSaveInvoice({
        invoiceNumber,
        clientName,
        projectName,
        demoUrl,
        prodUrl,
        date: invoiceDate,
        items,
        includeAbono,
        abonoPrice,
        abonoItems,
        isFinanced,
        installments,
        interestRate,
        currentInstallment,
        exchangeRate,
        totalDueToday,
        devDiscount,
        abonoDiscount,
      });

      const parts = invoiceNumber.split("-");
      if (parts.length === 3) {
        const currentNum = Number(parts[2]);
        localStorage.setItem("mankerz_last_invoice_num", String(currentNum));
        
        const nextNum = currentNum + 1;
        const year = new Date().getFullYear();
        setInvoiceNumber(`MN-${year}-${String(nextNum).padStart(3, "0")}`);
      }

      setTimeout(() => {
        setIsEmailModalOpen(false);
        setEmailSendStatus("idle");
        setRecipientEmail("");
      }, 2000);

    } catch (err: any) {
      console.error(err);
      setEmailSendStatus("error");
      setEmailErrorMessage(err.message || "Ocurrió un error inesperado al enviar la factura.");
    }
  };


  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full max-w-6xl">
      {/* Inputs Panel (Left) */}
      <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 no-print">
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <h2 className="text-lg font-bold text-white">Datos de la Factura</h2>
          {(prefilledClient || prefilledInvoice) && (
            <button 
              onClick={onClearPrefill} 
              className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-2 py-1 rounded-md cursor-pointer hover:bg-emerald-500 hover:text-white transition-all"
            >
              Limpiar Pre-llenado
            </button>
          )}
        </div>

        {/* Client Selection */}
        <div className="space-y-1.5">
          <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Cargar desde Cliente</label>
          <select 
            onChange={(e) => handleSelectClient(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
          >
            <option value="">-- Seleccionar cliente --</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.clientName} - {c.projectName}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Cliente</label>
            <input 
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ej: Sergio"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Proyecto</label>
            <input 
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Ej: MiNave"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Link Demo (Staging)</label>
          <input 
            type="url"
            value={demoUrl}
            onChange={(e) => setDemoUrl(e.target.value)}
            placeholder="Ej: https://staging.minave.com.ar"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Link Finalizado (Producción)</label>
          <input 
            type="url"
            value={prodUrl}
            onChange={(e) => setProdUrl(e.target.value)}
            placeholder="Ej: https://minave.com.ar"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">N° Recibo</label>
            <input 
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Fecha</label>
            <input 
              type="text"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Task Items list */}
        <div className="space-y-4">
          <div className="flex justify-between items-center border-t border-slate-800 pt-4">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Tareas / Trabajos</span>
            <button 
              type="button"
              onClick={handleAddItem}
              className="flex items-center gap-1 text-[11px] font-bold bg-emerald-500 hover:bg-emerald-600 text-white px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors"
            >
              <Plus className="h-3.5 w-3.5" /> Agregar Item
            </button>
          </div>

          <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.id} className="flex gap-2 items-center">
                <input 
                  type="text"
                  placeholder="Descripción del servicio"
                  value={item.description}
                  onChange={(e) => handleItemChange(item.id, "description", e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500"
                />
                <input 
                  type="number"
                  placeholder="0"
                  value={item.price}
                  onChange={(e) => handleItemChange(item.id, "price", Number(e.target.value))}
                  className="w-20 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500 text-right"
                />
                <button 
                  type="button"
                  onClick={() => handleRemoveItem(item.id)}
                  className="p-1.5 text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4 items-center bg-slate-950/40 p-3 rounded-2xl border border-slate-850/60 mt-3">
            <span className="text-xs text-slate-300 font-bold uppercase tracking-wider">Descuento Desarrollo (%)</span>
            <input 
              type="number"
              min="0"
              max="100"
              value={devDiscount}
              onChange={(e) => setDevDiscount(Math.max(0, Math.min(100, Number(e.target.value))))}
              placeholder="0"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500 text-right font-mono"
            />
          </div>
        </div>

        {/* Financing Configuration */}
        <div className="border-t border-slate-800 pt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-xs text-white font-bold">Ofrecer a Crédito (Financiar)</span>
              <span className="text-[10px] text-slate-400">Dividir el pago de desarrollo en cuotas</span>
            </div>
            <input 
              type="checkbox"
              checked={isFinanced}
              onChange={(e) => setIsFinanced(e.target.checked)}
              className="h-4 w-4 text-emerald-500 border-slate-800 rounded focus:ring-emerald-500"
            />
          </div>

          {isFinanced && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Cant. de Cuotas</label>
                  <select
                    value={installments}
                    onChange={(e) => handleInstallmentsChange(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                  >
                    <option value="2">2 cuotas</option>
                    <option value="3">3 cuotas</option>
                    <option value="6">6 cuotas</option>
                    <option value="12">12 cuotas</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Interés Total (%)</label>
                  <input 
                    type="number"
                    value={interestRate}
                    onChange={(e) => setInterestRate(Number(e.target.value))}
                    placeholder="Ej: 10"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Cuota a cobrar en este recibo</label>
                <input 
                  type="number"
                  min="1"
                  max={installments}
                  value={currentInstallment}
                  onChange={(e) => setCurrentInstallment(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {/* Recomendaciones de Financiacion */}
              <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-4 space-y-2 text-[11px] leading-relaxed text-slate-300">
                <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                  <Info className="h-3.5 w-3.5" /> Tips de Financiación (MankerzCo)
                </div>
                <ul className="space-y-1.5 list-disc list-inside text-slate-400">
                  <li>
                    <strong className="text-white">2 o 3 Cuotas:</strong> Sugerido <span className="text-emerald-400 font-bold font-mono">0% interés</span>. Es un gran gancho comercial.
                  </li>
                  <li>
                    <strong className="text-white">6 Cuotas:</strong> Sugerido <span className="text-emerald-400 font-bold font-mono">10% interés</span> (Total: ${(subtotal * 1.1).toFixed(0)} USD).
                  </li>
                  <li>
                    <strong className="text-white">12 Cuotas:</strong> Sugerido <span className="text-emerald-400 font-bold font-mono">20% interés</span> (Total: ${(subtotal * 1.2).toFixed(0)} USD).
                  </li>
                  <li className="text-amber-400/90 font-medium list-none">
                    ⚠️ <strong className="text-white">Dólar vs Pesos:</strong> En Argentina, cobrá al tipo de cambio Dólar MEP o Blue del día del pago. ¡No fijes pesos fijos!
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Currency Conversion Configuration */}
        <div className="border-t border-slate-800 pt-4 space-y-4">
          <div className="flex flex-col">
            <span className="text-xs text-white font-bold">Conversor a Pesos (ARS)</span>
            <span className="text-[10px] text-slate-400">Establecé la cotización del dólar para calcular en pesos</span>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Cotización 1 USD (en ARS)</label>
            <input 
              type="number"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(Number(e.target.value))}
              placeholder="Ej: 1300"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Abono Configuration */}
        <div className="border-t border-slate-800 pt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-xs text-white font-bold">Incluir Abono Mensual</span>
              <span className="text-[10px] text-slate-400">Sumar costo de Hosting y Soporte mensual</span>
            </div>
            <input 
              type="checkbox"
              checked={includeAbono}
              onChange={(e) => setIncludeAbono(e.target.checked)}
              className="h-4 w-4 text-emerald-500 border-slate-800 rounded focus:ring-emerald-500"
            />
          </div>

          {includeAbono && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Costo Abono (USD)</label>
                  <input 
                    type="number"
                    value={abonoPrice}
                    onChange={(e) => setAbonoPrice(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Descuento (%)</label>
                  <input 
                    type="number"
                    min="0"
                    max="100"
                    value={abonoDiscount}
                    onChange={(e) => setAbonoDiscount(Math.max(0, Math.min(100, Number(e.target.value))))}
                    placeholder="0"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500 text-right font-mono"
                  />
                </div>
              </div>

              {/* Abono sub-items list */}
              <div className="space-y-2 border-t border-slate-800/60 pt-3">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Detalles del Abono</span>
                  <button 
                    type="button"
                    onClick={handleAddAbonoItem}
                    className="flex items-center gap-1 text-[10px] font-bold text-emerald-450 hover:text-emerald-300 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Agregar Detalle
                  </button>
                </div>

                <div className="space-y-2">
                  {abonoItems.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <input 
                        type="text"
                        value={item}
                        onChange={(e) => handleAbonoItemChange(index, e.target.value)}
                        placeholder={index === 0 ? "Ej: Soporte Mensual" : "Ej: Hosting y Servidor"}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500"
                      />
                      {index > 0 && (
                        <button 
                          type="button"
                          onClick={() => handleRemoveAbonoItem(index)}
                          className="p-1.5 text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons (Print & WhatsApp & Email) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="h-12 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-750 font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors text-xs"
          >
            <Printer className="h-4 w-4" />
            Imprimir / PDF
          </button>
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="h-12 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md shadow-emerald-500/10 text-xs"
          >
            <MessageCircle className="h-4.5 w-4.5" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => setIsEmailModalOpen(true)}
            className="h-12 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors text-xs"
          >
            <Mail className="h-4 w-4" />
            Enviar Email
          </button>
        </div>
      </div>

      {/* Invoice Sheet Preview (Right) */}
      <div className="lg:col-span-7 bg-white text-slate-900 border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-lg min-h-[700px] flex flex-col justify-between invoice-container">
        
        <div className="space-y-8">
          {/* Header */}
          <div className="flex justify-between items-start border-b border-slate-100 pb-6">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">{profile?.company_name || "Mi Negocio"}</h1>
              <p className="text-[11px] text-slate-500 tracking-wide mt-1">{profile?.tax_id ? `CUIT/Tax ID: ${profile.tax_id}` : "Detalles del Emisor"}</p>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">Portal de Facturación</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase tracking-widest font-extrabold text-slate-400">Recibo / Factura</span>
              <p className="text-sm font-bold text-slate-800 font-mono mt-1">N° {invoiceNumber}</p>
              <p className="text-xs text-slate-500 mt-0.5">{invoiceDate}</p>
            </div>
          </div>

          {/* Client metadata */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[8px] uppercase tracking-widest font-extrabold text-slate-400">Cliente</p>
              <p className="text-sm font-bold text-slate-800">{clientName || "Sin especificar"}</p>
            </div>
            <div>
              <p className="text-[8px] uppercase tracking-widest font-extrabold text-slate-400">Proyecto</p>
              <p className="text-sm font-bold text-slate-800">{projectName || "Sin especificar"}</p>
            </div>
            {demoUrl && (
              <div className="col-span-2 sm:col-span-1 border-t border-slate-100 pt-2.5 mt-0.5">
                <p className="text-[8px] uppercase tracking-widest font-extrabold text-slate-400">Link Demo (Staging)</p>
                <a 
                  href={demoUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 font-mono hover:underline"
                >
                  {demoUrl}
                </a>
              </div>
            )}
            {prodUrl && (
              <div className="col-span-2 sm:col-span-1 border-t border-slate-100 pt-2.5 mt-0.5">
                <p className="text-[8px] uppercase tracking-widest font-extrabold text-slate-400">Link Finalizado (Producción)</p>
                <a 
                  href={prodUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 font-mono hover:underline"
                >
                  {prodUrl}
                </a>
              </div>
            )}
          </div>

          {/* Table Items */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-widest font-extrabold text-slate-400">Detalle de conceptos</h3>
            
            <div className="border border-slate-100 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 font-bold text-slate-600">
                    <th className="p-4">Descripción del servicio</th>
                    <th className="p-4 text-right w-24">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="p-4 font-medium">{item.description || "(Item vacío)"}</td>
                      <td className="p-4 text-right font-mono">${item.price.toLocaleString("es-AR")}.00</td>
                    </tr>
                  ))}
                  
                  {devDiscount > 0 && (
                    <tr className="bg-rose-500/5 text-rose-700 font-medium">
                      <td className="p-4 font-semibold text-rose-800">
                        Descuento Desarrollo (-{devDiscount}%)
                      </td>
                      <td className="p-4 text-right font-mono font-semibold text-rose-800">
                        -USD ${devDiscountAmount.toLocaleString("es-AR")}.00
                      </td>
                    </tr>
                  )}
                  
                  {includeAbono && (
                    <tr className="bg-slate-50/50">
                      <td className="p-4 font-semibold text-slate-900">
                        Abono Mensual Recurrente {abonoDiscount > 0 && <span className="text-[10px] text-red-500 font-bold ml-2">(-{abonoDiscount}% desc.)</span>} <br/>
                        <ul className="list-disc list-inside text-[9px] font-normal text-slate-500 mt-1 space-y-0.5">
                          {abonoItems.map((item, index) => (
                            <li key={index}>{item || "(Vacío)"}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="p-4 text-right font-mono font-semibold text-slate-900">
                        {abonoDiscount > 0 ? (
                          <span>
                            <span className="line-through text-slate-400 mr-2">${abonoPrice.toLocaleString("es-AR")}.00</span>
                            ${abonoDueToday.toLocaleString("es-AR")}.00
                          </span>
                        ) : (
                          `$${abonoPrice.toLocaleString("es-AR")}.00`
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Payment accounts & Totals */}
        <div className="space-y-6 mt-12 border-t border-slate-100 pt-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <div className="flex flex-wrap gap-4 w-full sm:w-auto">
              {/* Development / One-time or Financed details card */}
              {subtotal > 0 && (
                !isFinanced ? (
                  <div className="bg-slate-50 border border-slate-100 text-slate-800 px-5 py-3 rounded-2xl flex flex-col justify-center gap-0.5">
                    <span className="text-[8px] uppercase tracking-widest font-extrabold text-slate-400">Total Pago Único</span>
                    <span className="text-base font-bold font-mono text-slate-800">
                      {devDiscount > 0 ? (
                        <span>
                          <span className="line-through text-slate-400 text-xs mr-2">${subtotal.toLocaleString("es-AR")}.00</span>
                          ${discountedSubtotal.toLocaleString("es-AR")}.00 USD
                        </span>
                      ) : (
                        `$${subtotal.toLocaleString("es-AR")}.00 USD`
                      )}
                    </span>
                    {exchangeRate > 0 && (
                      <span className="text-[9px] text-slate-500 font-mono">
                        ~${Math.round(discountedSubtotal * exchangeRate).toLocaleString("es-AR")} ARS
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-100 text-slate-800 px-5 py-3 rounded-2xl flex flex-col justify-center gap-0.5">
                    <span className="text-[8px] uppercase tracking-widest font-extrabold text-slate-400">Pago Financiado</span>
                    <span className="text-sm font-bold text-slate-800">{installments} cuotas de ${installmentValue.toFixed(2)} USD</span>
                    {exchangeRate > 0 && (
                      <span className="text-[9px] text-slate-500 font-mono">
                        (Cuota: ~${Math.round(installmentValue * exchangeRate).toLocaleString("es-AR")} ARS)
                      </span>
                    )}
                    <span className="text-[8px] text-slate-500">
                      Total: ${financedTotal.toFixed(2)} USD {interestRate > 0 ? `(${interestRate}% interés)` : '(Sin interés)'}
                      {devDiscount > 0 && ` (Incluye ${devDiscount}% desc.)`}
                    </span>
                  </div>
                )
              )}

              {includeAbono && (
                <div className="bg-emerald-500/5 text-emerald-600 px-5 py-3 rounded-2xl border border-emerald-500/10 flex flex-col justify-center gap-0.5">
                  <span className="text-[8px] uppercase tracking-widest font-extrabold text-emerald-700/80">Abono Mensual</span>
                  <span className="text-base font-bold font-mono text-emerald-600">
                    {abonoDiscount > 0 ? (
                      <span>
                        <span className="line-through text-emerald-400 text-xs mr-2">${abonoPrice.toLocaleString("es-AR")}.00</span>
                        ${abonoDueToday.toLocaleString("es-AR")}.00
                      </span>
                    ) : (
                      `$${abonoPrice.toLocaleString("es-AR")}.00`
                    )}
                    /mes
                  </span>
                  {exchangeRate > 0 && (
                    <span className="text-[9px] text-emerald-600/80 font-mono">
                      ~${Math.round(abonoDueToday * exchangeRate).toLocaleString("es-AR")} ARS/mes
                    </span>
                  )}
                </div>
              )}

              {/* Total Due Today Card */}
              <div className="bg-slate-900 text-white px-5 py-3 rounded-2xl flex flex-col justify-center gap-0.5">
                <span className="text-[8px] uppercase tracking-widest font-extrabold text-white/50">Total a Pagar Hoy</span>
                <span className="text-lg font-black font-mono text-white">${totalDueToday.toLocaleString("es-AR")}.00 USD</span>
                {exchangeRate > 0 && (
                  <span className="text-[10px] text-emerald-400 font-bold font-mono block leading-none mt-0.5">
                    ~${Math.round(totalDueToday * exchangeRate).toLocaleString("es-AR")} ARS
                  </span>
                )}
                {isFinanced && subtotal > 0 ? (
                  <span className="text-[8px] text-white/60 mt-0.5 block">Incluye Cuota {currentInstallment} de {installments} (Cambio: 1 USD = ${exchangeRate} ARS)</span>
                ) : (
                  exchangeRate > 0 && <span className="text-[8px] text-white/40 block mt-0.5">Cotización: 1 USD = ${exchangeRate} ARS</span>
                )}
              </div>
            </div>

            <p className="text-[10px] text-slate-400 max-w-xs text-left leading-relaxed">
              Los importes detallados en USD pueden ser transferidos a su equivalente en pesos argentinos (ARS) según el tipo de cambio pactado en la fecha del pago.
            </p>
          </div>

          {/* Payment Methods */}
          <div className="border-t border-slate-100 pt-5 space-y-4">
            <h4 className="text-[10px] uppercase tracking-widest font-extrabold text-slate-400 flex items-center gap-1.5">
              <Landmark className="h-3.5 w-3.5" /> Datos de pago para transferencia
            </h4>

            {(!profile?.payment_details?.bankAccounts || profile.payment_details.bankAccounts.length === 0) ? (
              <p className="text-[10px] text-slate-450 italic">No se han configurado cuentas bancarias de cobro en la sección de "Cuentas".</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px] leading-relaxed">
                {profile.payment_details.bankAccounts.map((acc: any) => (
                  <div key={acc.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50">
                    <p className="font-bold text-slate-800 border-b border-slate-200/60 pb-1.5 mb-1.5">{acc.title} ({acc.type})</p>
                    <p><span className="text-slate-400">Titular:</span> {acc.titular}</p>
                    <p><span className="text-slate-400">Alias:</span> <span className="font-mono bg-white border border-slate-200/50 px-1 py-0.5 rounded-sm">{acc.alias}</span></p>
                    <p><span className="text-slate-400">CBU/CVU:</span> <span className="font-mono">{acc.cbu}</span></p>
                    <p><span className="text-slate-400">CUIT:</span> {acc.cuit}</p>
                    <p className="text-[9px] text-slate-500 font-medium mt-1">{acc.banco}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {isEmailModalOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl relative space-y-5">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <Mail className="h-4.5 w-4.5 text-emerald-450" /> Enviar Factura por Email
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsEmailModalOpen(false);
                    setEmailSendStatus("idle");
                  }}
                  className="text-slate-450 hover:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Cerrar
                </button>
              </div>

              <form onSubmit={handleSendEmail} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block">
                    Email del Cliente
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="cliente@correo.com"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    disabled={emailSendStatus === "loading"}
                  />
                </div>

                {emailSendStatus === "loading" && (
                  <div className="bg-slate-950/50 border border-slate-850 rounded-xl p-3 flex items-center gap-3 text-xs text-slate-450">
                    <div className="animate-spin w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full"></div>
                    <span>Enviando correo con Resend...</span>
                  </div>
                )}

                {emailSendStatus === "success" && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-xs text-emerald-400 font-bold">
                    ¡Factura enviada con éxito! Se guardó en el historial.
                  </div>
                )}

                {emailSendStatus === "error" && (
                  <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-xs text-rose-400">
                    <strong className="font-bold block">Error al enviar:</strong>
                    {emailErrorMessage}
                  </div>
                )}

                <div className="flex gap-3 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEmailModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-950/70 border border-slate-850 text-xs font-bold text-slate-400 cursor-pointer"
                    disabled={emailSendStatus === "loading"}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md cursor-pointer"
                    disabled={emailSendStatus === "loading" || emailSendStatus === "success"}
                  >
                    {emailSendStatus === "loading" ? "Enviando..." : "Enviar Ahora"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
