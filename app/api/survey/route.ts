import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
// Compatible with the survey UI: POST {action,args} -> {data}
export async function POST(req: Request) {
  try {
    const { action, args } = await req.json();
    if (action === "records.list") {
      const rows = await prisma.surveyResponse.findMany({ orderBy: { createdAt: "asc" } });
      return NextResponse.json({ data: { records: rows.map(r => ({ id: r.id, value: r.data, createdAt: r.createdAt })) } });
    }
    if (action === "records.create") {
      const key = args?.idempotency_key || undefined;
      if (key) {
        const existing = await prisma.surveyResponse.findUnique({ where: { idempotencyKey: key } });
        if (existing) return NextResponse.json({ data: { id: existing.id, value: existing.data } });
      }
      const rec = await prisma.surveyResponse.create({ data: { data: args?.value ?? {}, idempotencyKey: key } });
      return NextResponse.json({ data: { id: rec.id, value: rec.data } });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}
