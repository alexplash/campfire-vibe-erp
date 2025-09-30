"use client";

import { useState, useEffect } from "react";
import { UserIcon, PlusIcon } from "@heroicons/react/16/solid";
import useSWR from "swr";
import { fetchClients, createClient, createInvoice, fetchInvoices } from "./utils/api";
import { Client, Invoice } from "./types/invoice";

export default function Home() {
  const { data } = useSWR("/api/profile", {
    fetcher: (url: string) => fetch(url).then((res) => res.json()),
  });

  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false);
  const [showClientDialog, setShowClientDialog] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [invoice, setInvoice] = useState<Invoice>({
    id: "",
    clientId: "",
    invoice_date: "",
    due_date: "",
    ship_adr: "",
    items: [
      { product: "", rate: 0, quantity: 0, tax: 0 },
    ],
  });

  const [newClient, setNewClient] = useState({ name: "", email: "" });
  const [fetchedInvoices, setFetchedInvoices] = useState<Invoice[]>([]);

  // ✅ Fetch all clients once on page load
  useEffect(() => {
    const loadClients = async () => {
      try {
        const data = await fetchClients();
        setClients(data);
      } catch (err) {
        console.error("Failed to load clients:", err);
      }
    };
    loadClients();
  }, []);

  useEffect(() => {
    const loadInvoices = async () => {
      try {
        const data = await fetchInvoices();
        setFetchedInvoices(data);
        console.log("INVOICES: ", data);
      } catch (err) {
        console.error("Failed to load invoices:", err);
      }
    };
    loadInvoices();
  }, []);

  const handleInvoiceChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (["product", "rate", "quantity", "tax"].includes(name)) {
      setInvoice((prev) => ({
        ...prev,
        items: { ...prev.items, [name]: ["rate", "quantity", "tax"].includes(name) ? Number(value) : value },
      }));
    } else {
      setInvoice((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {

      const createdInvoice = await createInvoice(
        invoice.clientId, // ✅ clientId string
        invoice.invoice_date,
        invoice.due_date,
        invoice.ship_adr,
        invoice.items
      );

      console.log("Invoice created:", createdInvoice);

      // 🧠 Normalize new invoice to frontend shape
      const normalizedInvoice = {
        id: createdInvoice.id,
        clientId: createdInvoice.clientId,
        invoice_date: createdInvoice.invoice_date,
        due_date: createdInvoice.due_date,
        ship_adr: createdInvoice.shipping_address,
        items: createdInvoice.items_str
          ? JSON.parse(createdInvoice.items_str)
          : createdInvoice.items || [],
      };

      // ✅ Update fetchedInvoices with the new invoice
      setFetchedInvoices((prev) => [...prev, normalizedInvoice]);

      // reset state
      setInvoice({
        id: "",
        clientId: "",
        invoice_date: "",
        due_date: "",
        ship_adr: "",
        items: [{ product: "", rate: 0, quantity: 0, tax: 0 }],
      });
      setShowInvoiceDialog(false);
    } catch (error: any) {
      console.error("Failed to create invoice:", error);
    }
  };


  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // ✅ use the wrapper instead of raw fetch
      const created = await createClient(newClient.name, newClient.email);

      // ✅ update client list immediately
      setClients((prev) => [...prev, created]);

      // ✅ close dialog and reset form
      setShowClientDialog(false);
      setNewClient({ name: "", email: "" });
    } catch (error: any) {
      console.error("Failed to save client:", error);
      alert(error.message || "Failed to save client");
    }
  };

  return (
    <div>
      <div className="flex justify-between border-b p-4">
        <h6 className="font-bold">Vibe ERP</h6>
        {data && (
          <div className="flex items-center gap-2">
            <button className="rounded-full bg-gray-100 p-2">
              <UserIcon className="h-4 w-4" />
            </button>
            <div>{data.email}</div>
          </div>
        )}
      </div>

      {/* Floating plus button */}
      <div className="fixed bottom-6 right-6">
        <button
          onClick={() => setShowInvoiceDialog(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-4 shadow-lg focus:outline-none"
        >
          <PlusIcon className="h-6 w-6" />
        </button>
      </div>

      {/* Invoice Dialog */}
      {showInvoiceDialog && (
        <InvoiceDialog
          invoice={invoice}
          clients={clients}
          onClose={() => setShowInvoiceDialog(false)}
          onChange={handleInvoiceChange}
          onSubmit={handleInvoiceSubmit}
          onAddClient={() => setShowClientDialog(true)}
          setInvoice={setInvoice}
        />
      )}

      {/* Add Client Dialog */}
      {showClientDialog && (
        <AddClientDialog
          newClient={newClient}
          onChange={setNewClient}
          onClose={() => setShowClientDialog(false)}
          onSubmit={handleAddClient}
        />
      )}

      {/* 📊 Invoice Grid View */}
      {!showInvoiceDialog && !showClientDialog && (
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {fetchedInvoices.length === 0 ? (
            <div className="text-gray-500 text-center col-span-full">
              No invoices found. Create one to get started.
            </div>
          ) : (
            fetchedInvoices.map((inv) => (
              <div
                key={inv.id}
                className="bg-white shadow-md rounded-xl p-4 border hover:shadow-lg transition-shadow"
              >
                <h3 className="text-lg font-semibold mb-2">
                  {clients.find((c) => c.id === inv.clientId)?.name || "Unknown Client"}
                </h3>
                <p className="text-sm text-gray-600 mb-1">
                  📅 Invoice Date: <span className="font-medium">{inv.invoice_date}</span>
                </p>
                <p className="text-sm text-gray-600 mb-1">
                  ⏰ Due Date: <span className="font-medium">{inv.due_date}</span>
                </p>
                <p className="text-sm text-gray-600 mb-1">
                  📍 Shipping: <span className="font-medium">{inv.ship_adr}</span>
                </p>

                <div className="mt-3 border-t pt-3">
                  <h4 className="text-sm font-semibold mb-2">🧾 Items:</h4>
                  <ul className="text-sm space-y-1">
                    {inv.items.map((item, i) => (
                      <li key={i} className="flex justify-between">
                        <span>{item.product}</span>
                        <span className="text-gray-700">
                          {item.quantity} × ${item.rate} (+{item.tax}%)
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function InvoiceDialog({ invoice, clients, onClose, onChange, onSubmit, onAddClient, setInvoice }: any) {
  // ➕ Add a new empty product row
  const addNewItem = () => {
    setInvoice((prev: any) => ({
      ...prev,
      items: [...prev.items, { product: "", rate: 0, quantity: 0, tax: 0 }],
    }));
  };

  // ✏️ Update a specific product row by index
  const handleItemChange = (index: number, field: string, value: string | number) => {
    setInvoice((prev: any) => {
      const updatedItems = [...prev.items];
      updatedItems[index] = {
        ...updatedItems[index],
        [field]: ["rate", "quantity", "tax"].includes(field) ? Number(value) : value,
      };
      return { ...prev, items: updatedItems };
    });
  };

  // 🗑️ Remove a product row
  const removeItem = (index: number) => {
    setInvoice((prev: any) => {
      const updatedItems = prev.items.filter((_: any, i: number) => i !== index);
      return { ...prev, items: updatedItems };
    });
  };

  // ✅ Custom validation before saving
  const validateInvoice = () => {
    if (
      !invoice.clientId ||
      !invoice.invoice_date ||
      !invoice.due_date ||
      !invoice.ship_adr
    ) {
      alert("Please fill out all invoice fields.");
      return false;
    }

    for (const item of invoice.items) {
      if (
        !item.product ||
        item.rate === null ||
        item.quantity === null ||
        item.tax === null ||
        item.rate === 0 ||
        item.quantity === 0
      ) {
        alert("Please fill out all product details and ensure rate and quantity are greater than 0.");
        return false;
      }
    }

    return true;
  };

  // 🧠 Wrapped submit handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateInvoice()) return;
    onSubmit(e); // ✅ Only call parent's onSubmit if valid
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 relative">
        <h2 className="text-xl font-semibold mb-4">Create Invoice</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* CLIENT SELECT */}
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium mb-1">Client</label>
            <button type="button" onClick={onAddClient} className="text-blue-600 text-sm underline">
              + Add New Client
            </button>
          </div>

          <select
            name="clientId"
            value={invoice.clientId}
            onChange={onChange}
            className="w-full border rounded-md p-2"
            required
          >
            <option value="">Select Client</option>
            {clients.map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.email})
              </option>
            ))}
          </select>

          {/* DATES & SHIPPING */}
          <div>
            <label className="block text-sm font-medium mb-1">Invoice Date</label>
            <input
              type="date"
              name="invoice_date"
              value={invoice.invoice_date}
              onChange={onChange}
              className="w-full border rounded-md p-2"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Due Date</label>
            <input
              type="date"
              name="due_date"
              value={invoice.due_date}
              onChange={onChange}
              className="w-full border rounded-md p-2"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Shipping Address</label>
            <input
              type="text"
              name="ship_adr"
              value={invoice.ship_adr}
              onChange={onChange}
              className="w-full border rounded-md p-2"
              placeholder="123 Main St, City, Country"
              required
            />
          </div>

          {/* 🧠 Dynamic Product Items Section */}
          <div className="border-t pt-4">
            <h3 className="font-medium mb-3">Item Details</h3>

            {invoice.items.map((item: any, index: number) => (
              <div key={index} className="mb-4 border rounded-lg p-3 bg-gray-50 relative">
                {/* 🗑️ Remove item button */}
                {invoice.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700 text-sm"
                    title="Remove item"
                  >
                    ✕
                  </button>
                )}

                <div>
                  <label className="block text-sm font-medium mb-1">Product</label>
                  <input
                    type="text"
                    value={item.product}
                    onChange={(e) => handleItemChange(index, "product", e.target.value)}
                    className="w-full border rounded-md p-2"
                    placeholder="Enter product name"
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-4 mt-2">
                  <div>
                    <label className="block text-sm font-medium mb-1">Rate</label>
                    <input
                      type="number"
                      value={item.rate}
                      onChange={(e) => handleItemChange(index, "rate", e.target.value)}
                      className="w-full border rounded-md p-2"
                      placeholder="e.g. 100"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Quantity</label>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, "quantity", e.target.value)}
                      className="w-full border rounded-md p-2"
                      placeholder="e.g. 5"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Tax (%)</label>
                    <input
                      type="number"
                      value={item.tax}
                      onChange={(e) => handleItemChange(index, "tax", e.target.value)}
                      className="w-full border rounded-md p-2"
                      placeholder="e.g. 10"
                      required
                    />
                  </div>
                </div>
              </div>
            ))}

            {/* ➕ Add Item Button */}
            <button
              type="button"
              onClick={addNewItem}
              className="mt-2 text-blue-600 text-sm font-medium hover:underline"
            >
              + Add Item
            </button>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex justify-end gap-2 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700"
            >
              Save Invoice
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ✅ Add Client dialog separated for cleanliness
function AddClientDialog({ newClient, onChange, onClose, onSubmit }: any) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 relative">
        <h2 className="text-xl font-semibold mb-4">Add New Client</h2>
        <form onSubmit={onSubmit} className="space-y-4">
          <input
            type="text"
            name="name"
            value={newClient.name}
            onChange={(e) => onChange({ ...newClient, name: e.target.value })}
            className="w-full border rounded-md p-2"
            placeholder="Client Name"
            required
          />
          <input
            type="email"
            name="email"
            value={newClient.email}
            onChange={(e) => onChange({ ...newClient, email: e.target.value })}
            className="w-full border rounded-md p-2"
            placeholder="Client Email"
            required
          />
          <div className="flex justify-end gap-2 mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-100">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700">
              Save Client
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
