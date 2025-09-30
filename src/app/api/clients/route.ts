import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const clients = await prisma.client.findMany({
      orderBy: {
        name: "asc", // optional: sorts alphabetically by name
      },
    });

    console.log("CLIENTS: ", clients);
    return NextResponse.json(clients);
  } catch (error) {
    console.error("Error fetching clients:", error);
    return NextResponse.json(
      { error: "Failed to fetch clients" },
      { status: 500 }
    );
  }
}

// ✅ POST: create a new client
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email } = body;

    // Basic validation
    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required" },
        { status: 400 }
      );
    }

    // Create client in the database
    const newClient = await prisma.client.create({
      data: {
        name,
        email,
      },
    });

    return NextResponse.json(newClient, { status: 201 });
  } catch (error: any) {
    console.error("Error creating client:", error);

    // Handle unique constraint violation (email must be unique)
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "A client with this email already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create client" },
      { status: 500 }
    );
  }
}
