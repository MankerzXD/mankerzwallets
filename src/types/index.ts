export interface ClientProject {
  id: string;
  clientName: string;
  projectName: string;
  demoUrl?: string;
  prodUrl?: string;
  devPrice: number;
  abonoPrice: number;
  status: "active" | "warning" | "suspended" | "redirect";
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  price: number;
}

export interface SavedInvoice {
  id: string;
  invoiceNumber: string;
  clientName: string;
  projectName: string;
  demoUrl?: string;
  prodUrl?: string;
  date: string;
  items: InvoiceItem[];
  includeAbono: boolean;
  abonoPrice: number;
  abonoItems: string[];
  isFinanced: boolean;
  installments: number;
  interestRate: number;
  currentInstallment: number;
  exchangeRate: number;
  totalDueToday: number;
  devDiscount: number;
  abonoDiscount: number;
}
