import { NextResponse } from "next/server";
import { getTree } from "@/lib/tree";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rootId = searchParams.get("rootId") ?? undefined;
  const depth = Number(searchParams.get("depth") ?? 5);
  const tree = await getTree(rootId, depth);
  return NextResponse.json({ tree });
}
