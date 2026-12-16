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

export async function loadPrograms(count: number) {
  const key = process.env.BIZINFO_API_KEY;
  if (!key) throw new Error("Missing Bizinfo configuration");

  const url = new URL("https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do");
  url.searchParams.set("crtfcKey", key);
  url.searchParams.set("dataType", "json");
  url.searchParams.set("searchCnt", String(count));
  // The full feed exceeds Next's per-entry limit. Cache only the shortlisted results.
  const response = await fetch(url, {
    signal: AbortSignal.timeout(13000),
    ...(count ? { next: { revalidate: 1800 } } : { cache: "no-store" as const }),
  });
  if (!response.ok) throw new Error("Bizinfo unavailable");
  const payload = await response.json();
  const rawItems = Array.isArray(payload?.jsonArray)
    ? payload.jsonArray
    : payload?.jsonArray?.item ?? payload?.item;
  if (!rawItems) throw new Error("Invalid Bizinfo response");
  const items: BizInfoItem[] = Array.isArray(rawItems) ? rawItems : [rawItems];
  return items.map((item) => {
    const title = clean(item.pblancNm || item.title || "제목 미등록 공고");
    const id = item.pblancId || item.seq;
    const base = "https://www.bizinfo.go.kr/";
    const fallback = id ? base + "sii/siia/selectSIIA200Detail.do?pblancId=" + encodeURIComponent(id) : base;
    let link = fallback;
    try {
      const url = new URL(item.pblancUrl || item.link || fallback, base);
      if (url.hostname === "www.bizinfo.go.kr" || url.hostname === "bizinfo.go.kr") {
        url.protocol = "https:";
        if (url.protocol === "https:") link = url.href;
      }
    } catch { /* Use the notice ID when its link is malformed. */ }
    return {
      id: id || title,
      category: item.pldirSportRealmLclasCodeNm || item.lcategory || "기타",
      org: item.jrsdInsttNm || item.author || "주관기관 정보 없음",
      title,
      desc: clean(item.bsnsSumryCn || item.description || "공고문에서 지원 내용을 확인해 주세요."),
      deadline: item.reqstBeginEndDe || item.reqstDt || "공고문 확인",
      tag: item.trgetNm || "공고문 확인",
      keywords: item.hashtags || item.hashTags || "",
      link,
    };
  });
}
