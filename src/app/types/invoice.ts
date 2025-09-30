

export interface Client {
    id: string;
    name: string;
    email: string;
}

export interface InvoiceItem {
    product: string;
    rate: number;
    quantity: number;
    tax: number;
}

export interface Invoice {
    id: string
    clientId: string;
    invoice_date: string;
    due_date: string;
    ship_adr: string;
    items: InvoiceItem[];
}