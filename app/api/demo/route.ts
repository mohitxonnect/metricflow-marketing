import { NextResponse } from "next/server";
import { z } from "zod";

const demoRequestSchema = z.object({
  name: z.string().trim().min(2, "Add your name so we know what to call you.").max(100),
  email: z.string().trim().email("Enter a valid work email.").max(254),
  company: z.string().trim().min(2, "Add your company or project name.").max(120),
  intent: z.enum(["demo", "sandbox"]),
});

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ message: "We couldn’t read that request. Please try again." }, { status: 400 });
  }

  const result = demoRequestSchema.safeParse(payload);
  if (!result.success) {
    return NextResponse.json(
      { message: result.error.issues[0]?.message ?? "Check your details and try again." },
      { status: 400 },
    );
  }

  return NextResponse.json({
    message:
      result.data.intent === "sandbox"
        ? `Thanks, ${result.data.name.split(" ")[0]}. Your sample sandbox request is ready for ${result.data.company}.`
        : `Thanks, ${result.data.name.split(" ")[0]}. We’ve noted your demo request for ${result.data.company}.`,
  });
}
