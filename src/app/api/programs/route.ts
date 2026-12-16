import { NextResponse } from "next/server";

export const revalidate = 1800;

type BizInfoItem = {
  title?: string;
  pblancNm?: string;
  link?: string;
  pblancUrl?: string;
  author?: string;
  jrsdInsttNm?: string;
  description?: string;
  bsnsSumryCn?: string;
  lcategory?: string;
  pldirSportRealmLclasCodeNm?: string;
  reqstDt?: string;
  reqstBeginEndDe?: string;
  hashTags?: string;
  hashtags?: string;
  trgetNm?: string;
  pblancId?: string;
  seq?: string;
};

function clean(value: string) {
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}

export async function GET() {
  const key = process.env.BIZINFO_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "기업마당 API 인증키가 설정되지 않았습니다." }, { status: 503 });
  }

  const url = new URL("https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do");
  url.searchParams.set("crtfcKey", key);
  url.searchParams.set("dataType", "json");
  url.searchParams.set("searchCnt", "100");

  try {
    const response = await fetch(url, { next: { revalidate } });
    if (!response.ok) {
      return NextResponse.json({ error: "기업마당 공고를 불러오지 못했습니다." }, { status: 502 });
    }
    const payload = await response.json();
    const rawItems = Array.isArray(payload?.jsonArray)
      ? payload.jsonArray
      : payload?.jsonArray?.item ?? payload?.item ?? [];
    const items: BizInfoItem[] = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];
    const programs = items.map((item) => {
      const title = clean(item.pblancNm || item.title || "제목 미등록 공고");
      const link = new URL(item.pblancUrl || item.link || "/", "https://www.bizinfo.go.kr/");
      return {
        id: item.pblancId ?? item.seq ?? title,
        category: item.pldirSportRealmLclasCodeNm || item.lcategory || "기타",
        org: item.jrsdInsttNm ?? item.author ?? "주관기관 정보 없음",
        title,
        desc: clean(item.bsnsSumryCn || item.description || "공고문에서 지원 내용을 확인해 주세요."),
        deadline: item.reqstBeginEndDe || item.reqstDt || "공고문 확인",
        tag: item.trgetNm || "공고문 확인",
        keywords: item.hashtags || item.hashTags || "",
        link: /^https?:$/.test(link.protocol) ? link.href : "https://www.bizinfo.go.kr/",
      };
    });
    return NextResponse.json({ programs, updatedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ error: "기업마당 응답을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요." }, { status: 502 });
  }
}
