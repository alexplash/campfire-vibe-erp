
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { clientId, invoice_date, due_date, shipping_address, items_str } = body;

    if (!clientId || !invoice_date || !due_date || !shipping_address || !items_str) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const invoice = await prisma.invoice.create({
      data: {
        clientId,
        invoice_date,
        due_date,
        shipping_address,
        items_str,
      },
    });

    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    console.error("Error creating invoice:", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}



export async function GET() {
  try {
    const invoices = await prisma.invoice.findMany({
      orderBy: { invoice_date: "desc" },
    });
    console.log("INVOICES: ", invoices);
    return NextResponse.json(invoices);
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
  }
}
