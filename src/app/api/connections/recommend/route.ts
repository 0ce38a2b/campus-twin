import { ZodError } from "zod";
import { recommendConnections } from "@/lib/email-twin/services";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await recommendConnections(body);

    return Response.json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        {
          error: "Invalid recommendation payload.",
          details: error.flatten(),
        },
        { status: 400 },
      );
    }

    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json(
      {
        error: "Connection recommendation failed.",
        details: message,
      },
      { status: 500 },
    );
  }
}
