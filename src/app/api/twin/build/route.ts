import { ZodError } from "zod";
import { buildTwin } from "@/lib/email-twin/services";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await buildTwin(body);

    return Response.json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        {
          error: "Invalid twin build payload.",
          details: error.flatten(),
        },
        { status: 400 },
      );
    }

    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json(
      {
        error: "Twin build failed.",
        details: message,
      },
      { status: 500 },
    );
  }
}
