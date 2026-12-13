// @ts-nocheck
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { invalidateSiteConfigCache } from "@/lib/site-config";
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    await db.siteConfig.delete({ where: { id } });
    invalidateSiteConfigCache();
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete config" }, { status: 500 });
  }
}
