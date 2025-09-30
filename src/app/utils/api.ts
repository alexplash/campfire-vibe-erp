
import { Client, InvoiceItem, Invoice } from '@/src/app/types/invoice';


export async function fetchClients(): Promise<Client[]> {
  const res = await fetch("/api/clients", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch clients: ${res.status}`);
  }

  return res.json();
}


export async function createClient(name: string, email: string): Promise<Client> {
  const res = await fetch("/api/clients", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, email }),
  });

  if (!res.ok) {
    const errorBody = await res.json();
    throw new Error(errorBody.error || `Failed to create client: ${res.status}`);
  }

  const newClient: Client = await res.json();
  return newClient;
}


export async function createInvoice(
  clientId: string,
  invoice_date: string,
  due_date: string,
  shipping_address: string,
  items: InvoiceItem[]
) {
  const res = await fetch("/api/invoices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      clientId,
      invoice_date,
      due_date,
      shipping_address,
      items_str: JSON.stringify(items),
    }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to create invoice");
  }

  return res.json();
}



export async function fetchInvoices(): Promise<Invoice[]> {
  const res = await fetch("/api/invoices", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch invoices: ${res.status}`);
  }

  const data = await res.json();

  // ✅ Normalize SQLite response into your frontend Invoice shape
  const parsedData: Invoice[] = data.map((invoice: any) => ({
    id: invoice.id,
    clientId: invoice.clientId,
    invoice_date: invoice.invoice_date,
    due_date: invoice.due_date,
    ship_adr: invoice.shipping_address, // 🪄 rename shipping_address → ship_adr
    items: invoice.items_str ? JSON.parse(invoice.items_str) : [], // 🪄 parse string → array
  }));

  return parsedData;
}