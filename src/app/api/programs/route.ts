import { NextResponse } from "next/server";
import { loadPrograms } from "../bizinfo";

export const revalidate = 1800;

export async function GET() {
  if (!process.env.BIZINFO_API_KEY) {
    return NextResponse.json({ error: "기업마당 API 인증키가 설정되지 않았습니다." }, { status: 503 });
  }
  try {
    const programs = await loadPrograms(100);
    return NextResponse.json({ programs, updatedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ error: "기업마당 공고를 불러오지 못했습니다." }, { status: 502 });
  }
}

