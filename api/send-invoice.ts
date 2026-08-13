import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
const resendApiKey = process.env.RESEND_API_KEY || "";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default async function handler(req: any, res: any) {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // 1. Verify Authentication Token
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token de autorización faltante o inválido" });
  }

  const token = authHeader.split(" ")[1];
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);

  if (authError || !user) {
    return res.status(401).json({ error: "No autorizado. Token inválido o expirado." });
  }

  // 2. Parse Request Body
  const { toEmail, invoice, profile } = req.body;

  if (!toEmail || !invoice) {
    return res.status(400).json({ error: "Faltan parámetros requeridos: toEmail o invoice" });
  }

  if (!resendApiKey) {
    return res.status(500).json({ error: "Configuración incompleta: RESEND_API_KEY no está configurada en el servidor" });
  }

  try {
    // 3. Format email body
    const companyName = profile?.company_name || "MankerzWallet Client";
    const logoUrl = profile?.logo_url || "";
    const taxId = profile?.tax_id || "";
    
    // Construct items list HTML
    let itemsHtml = invoice.items.map((item: any) => `
      <tr>
        <td style="padding: 12px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; font-size: 14px; color: #334155;">
          ${item.description}
        </td>
        <td style="padding: 12px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-size: 14px; color: #0f172a; font-weight: 600;">
          USD $${Number(item.price).toLocaleString("es-AR", { minimumFractionDigits: 2 })}
        </td>
      </tr>
    `).join("");

    const subtotal = invoice.items.reduce((acc: number, curr: any) => acc + Number(curr.price || 0), 0);
    const devDiscount = Number(invoice.devDiscount || 0);
    if (devDiscount > 0) {
      const devDiscountAmount = subtotal * (devDiscount / 100);
      itemsHtml += `
        <tr style="background-color: #fef2f2;">
          <td style="padding: 12px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; font-size: 13px; color: #dc2626; font-weight: bold;">
            Descuento Desarrollo (-${devDiscount}%)
          </td>
          <td style="padding: 12px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-size: 13px; color: #dc2626; font-weight: bold;">
            -USD $${Number(devDiscountAmount).toLocaleString("es-AR", { minimumFractionDigits: 2 })}
          </td>
        </tr>
      `;
    }

    // Add abono section if included
    let abonoSectionHtml = "";
    if (invoice.includeAbono) {
      const abonoItemsHtml = (invoice.abonoItems || [])
        .map((item: string) => `<span style="display: inline-block; background-color: #f1f5f9; color: #475569; font-size: 11px; padding: 2px 8px; margin: 2px; border-radius: 4px; font-weight: 500;">${item}</span>`)
        .join(" ");

      const abonoPrice = Number(invoice.abonoPrice || 0);
      const abonoDiscount = Number(invoice.abonoDiscount || 0);
      const abonoDiscountAmount = abonoPrice * (abonoDiscount / 100);
      const finalAbono = abonoPrice - abonoDiscountAmount;

      let abonoDiscountLabel = "";
      if (abonoDiscount > 0) {
        abonoDiscountLabel = `<span style="color: #dc2626; font-size: 12px; margin-left: 6px; font-weight: bold;">(-${abonoDiscount}% desc.)</span>`;
      }

      abonoSectionHtml = `
        <tr style="background-color: #f8fafc;">
          <td style="padding: 12px 8px; border-bottom: 1px solid #e2e8f0;">
            <div style="font-weight: 600; font-size: 14px; color: #0f172a;">Abono Mensual de Mantenimiento${abonoDiscountLabel}</div>
            <div style="margin-top: 4px;">${abonoItemsHtml}</div>
          </td>
          <td style="padding: 12px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-size: 14px; color: #0f172a; font-weight: 600; vertical-align: top;">
            USD $${Number(finalAbono).toLocaleString("es-AR", { minimumFractionDigits: 2 })}
          </td>
        </tr>
      `;
    }

    // Financing details section
    let financingHtml = "";
    if (invoice.isFinanced) {
      const interestText = invoice.interestRate > 0 ? `con ${invoice.interestRate}% de interés` : "sin interés";
      financingHtml = `
        <div style="margin-top: 16px; padding: 12px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; font-size: 13px; color: #166534;">
          <strong>Esquema de Financiación:</strong> Cobro pactado en <strong>${invoice.installments} cuotas</strong> ${interestText}. 
          Esta factura corresponde a la cuota <strong>#${invoice.currentInstallment}</strong> de ${invoice.installments}.
        </div>
      `;
    }

    // Exchange rate conversion info
    let exchangeRateHtml = "";
    if (invoice.exchangeRate > 1) {
      const totalArs = invoice.totalDueToday * invoice.exchangeRate;
      exchangeRateHtml = `
        <div style="margin-top: 20px; border-top: 2px dashed #e2e8f0; padding-top: 16px; text-align: right;">
          <span style="font-size: 12px; color: #64748b;">Tipo de Cambio Conversión (1 USD = $${invoice.exchangeRate} ARS):</span>
          <div style="font-size: 20px; font-weight: 800; color: #10b981; margin-top: 4px;">
            ARS $${Number(totalArs).toLocaleString("es-AR", { minimumFractionDigits: 2 })}
          </div>
        </div>
      `;
    }

    // Payment Bank accounts details
    let bankAccountsHtml = "";
    const bankAccounts = profile?.payment_details?.bankAccounts || [];
    if (bankAccounts.length > 0) {
      const accountsList = bankAccounts.map((acc: any) => `
        <div style="padding: 12px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 8px; font-size: 13px;">
          <div style="font-weight: 700; color: #334155; margin-bottom: 4px;">${acc.bankName} (${acc.currency === "ARS" ? "Pesos" : "Dólares"})</div>
          <div style="color: #475569;"><span style="color: #64748b;">Titular:</span> ${acc.holderName}</div>
          ${acc.cbu ? `<div style="color: #475569;"><span style="color: #64748b;">CBU/CVU:</span> <code style="background-color: #e2e8f0; padding: 2px 4px; border-radius: 4px; font-family: monospace;">${acc.cbu}</code></div>` : ""}
          ${acc.alias ? `<div style="color: #475569;"><span style="color: #64748b;">Alias:</span> <code style="background-color: #e2e8f0; padding: 2px 4px; border-radius: 4px; font-family: monospace;">${acc.alias}</code></div>` : ""}
        </div>
      `).join("");

      bankAccountsHtml = `
        <div style="margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
          <h3 style="font-size: 14px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 12px;">Cuentas bancarias habilitadas para el pago:</h3>
          ${accountsList}
        </div>
      `;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Factura de Cobro</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; width: 100% !important;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f1f5f9; padding: 40px 10px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
                
                <!-- HEADER -->
                <tr>
                  <td style="padding: 32px 32px 24px 32px; background-color: #0f172a; color: #ffffff;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td>
                          ${logoUrl ? `<img src="${logoUrl}" alt="${companyName}" height="40" style="display: block; margin-bottom: 12px; border-radius: 6px;" />` : ""}
                          <h1 style="margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">${companyName}</h1>
                          ${taxId ? `<div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">CUIT/Tax ID: ${taxId}</div>` : ""}
                        </td>
                        <td align="right" style="vertical-align: top; text-align: right;">
                          <div style="font-size: 12px; text-transform: uppercase; font-weight: 700; letter-spacing: 1px; color: #10b981; margin-bottom: 4px;">Factura Emitida</div>
                          <div style="font-size: 14px; font-weight: 700; color: #ffffff;">${invoice.invoiceNumber}</div>
                          <div style="font-size: 12px; color: #94a3b8; margin-top: 2px;">${invoice.date}</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- CONTENT -->
                <tr>
                  <td style="padding: 32px;">
                    <div style="font-size: 15px; color: #334155; margin-bottom: 24px;">
                      Hola <strong>${invoice.clientName}</strong>,
                      <br /><br />
                      Se ha generado un nuevo requerimiento de cobro para el proyecto <strong>${invoice.projectName}</strong>. A continuación encontrarás el desglose de los conceptos facturados y los detalles para realizar la transferencia.
                    </div>

                    <!-- Items Table -->
                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse; margin-bottom: 24px;">
                      <thead>
                        <tr style="border-bottom: 2px solid #cbd5e1;">
                          <th style="padding: 8px 8px 12px 8px; text-align: left; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #475569;">Concepto</th>
                          <th style="padding: 8px 8px 12px 8px; text-align: right; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #475569; width: 120px;">Importe</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${itemsHtml}
                        ${abonoSectionHtml}
                      </tbody>
                    </table>

                    <!-- Financing Section -->
                    ${financingHtml}

                    <!-- Total Section -->
                    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; margin-top: 24px; text-align: right;">
                      <span style="font-size: 13px; color: #64748b; font-weight: 600;">Total a pagar hoy:</span>
                      <div style="font-size: 26px; font-weight: 900; color: #0f172a; margin-top: 4px;">
                        USD $${Number(invoice.totalDueToday).toLocaleString("es-AR", { minimumFractionDigits: 2 })}
                      </div>
                      ${exchangeRateHtml}
                    </div>

                    <!-- Bank Accounts -->
                    ${bankAccountsHtml}

                    <!-- Links dev / prod -->
                    ${(invoice.demoUrl || invoice.prodUrl) ? `
                      <div style="margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center;">
                        <h4 style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-top: 0; margin-bottom: 12px;">Enlaces del proyecto:</h4>
                        <div style="font-size: 13px;">
                          ${invoice.demoUrl ? `<a href="${invoice.demoUrl}" style="display: inline-block; background-color: #fef3c7; color: #d97706; padding: 6px 12px; text-decoration: none; font-weight: 700; border-radius: 6px; border: 1px solid #fde68a; margin: 0 4px;">Pruebas (Staging)</a>` : ""}
                          ${invoice.prodUrl ? `<a href="${invoice.prodUrl}" style="display: inline-block; background-color: #d1fae5; color: #059669; padding: 6px 12px; text-decoration: none; font-weight: 700; border-radius: 6px; border: 1px solid #a7f3d0; margin: 0 4px;">Producción (Web)</a>` : ""}
                        </div>
                      </div>
                    ` : ""}

                  </td>
                </tr>

                <!-- FOOTER -->
                <tr>
                  <td style="padding: 24px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #94a3b8;">
                    Este correo fue generado y enviado automáticamente mediante la plataforma MankerzWallet.
                    <br />
                    Si tenés alguna duda sobre el cobro, por favor contactate directamente con nosotros.
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    // 4. Send Email via Resend REST API
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify({
        from: `${companyName} <onboarding@resend.dev>`,
        to: [toEmail],
        subject: `Factura ${invoice.invoiceNumber} - ${invoice.projectName}`,
        html: htmlContent,
      }),
    });

    const resendData = await resendRes.json();

    if (!resendRes.ok) {
      console.error("Resend API error response:", resendData);
      return res.status(resendRes.status).json({
        error: "Error de la API de Resend",
        details: resendData,
      });
    }

    return res.status(200).json({ success: true, data: resendData });
  } catch (err: any) {
    console.error("Error sending email serverless function:", err);
    return res.status(500).json({ error: "Error interno del servidor al procesar el envío de correo", message: err.message });
  }
}
