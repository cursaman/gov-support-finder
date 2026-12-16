import { unstable_cache } from "next/cache";
import { loadPrograms } from "../bizinfo";
import { asContract, classify, type Opportunity } from "../../opportunities";

export const preferredRegion = "icn1";

const board = "https://www.nia.or.kr/site/nia_kor/ex/bbs/";
const list = board + "List.do?cbIdx=78336";

const business = unstable_cache(async () => {
  const programs = await loadPrograms(0);
  return programs.flatMap(p => {
    const item = asContract(p);
    return item && classify(item).length ? [item] : [];
  });
}, ["business-contracts-v1"], { revalidate: 1800 });

async function readPage(url: string) {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6500) });
  if (!res.ok) throw new Error("NIA unavailable");
  return res.text();
}

function plain(html: string) {
  return html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
}

function submission(text: string, label: string) {
  const found = text.match(new RegExp("입찰서\\s*제출\\s*" + label + "(?:일시)?\\s*[:：]?\\s*(\\d{4})[./-](\\d{1,2})[./-](\\d{1,2})\\s+(\\d{1,2}):(\\d{2})"));
  if (!found) return;
  const [,y,m,d,h,min] = found;
  return y + "-" + m.padStart(2,"0") + "-" + d.padStart(2,"0") + "T" + h.padStart(2,"0") + ":" + min + ":00+09:00";
}

async function withDetails(item: Opportunity) {
  const text = plain(await readPage(item.link));
  const budget = text.match(/사업(?:금액|예산)\s*[:：]\s*([\d,]+)\s*원/)?.[1];
  const bidNumber = text.match(/입찰공고번호\s*[:：]\s*([A-Za-z0-9-]+)/)?.[1];
  if (item.kind === "사전규격") {
    const dates = text.match(/공개\s*기간\s*[:：]\s*(\d{4})년\s*(\d+)월\s*(\d+)일.{0,10}?[~∼]\s*(?:(\d{4})년\s*)?(\d+)월\s*(\d+)일/);
    if (dates) {
      const [,y,m,d,y2,m2,d2] = dates;
      item.deadline = y + "-" + m.padStart(2,"0") + "-" + d.padStart(2,"0") + " ~ " +
        (y2 || y) + "-" + m2.padStart(2,"0") + "-" + d2.padStart(2,"0");
    }
  } else {
    item.starts = submission(text, "시작");
    item.closing = submission(text, "마감");
    if (item.closing) {
      item.deadline = (item.starts || item.published || "").slice(0,10) + " ~ " + item.closing.slice(0,10);
    }
  }
  return { ...item, budget, bidNumber };
}

const procurement = unstable_cache(async () => {
  const html = await readPage(list);
  const rows = Array.from(html.matchAll(/<a\b[^>]*doBbsFView\('78336',\s*'(\d+)'[^>]*>[\s\S]*?<\/a>/gi));
  if (!rows.length) throw new Error("Unknown NIA markup");
  const candidates = rows.flatMap(([row, id]) => {
    const raw = row.match(/class="subject[^"]*"[^>]*>([\s\S]*?)(?:<em|<\/span>)/i)?.[1];
    const published = row.match(/\d{4}\.\d{2}\.\d{2}/)?.[0].replaceAll(".", "-");
    if (!raw || !published || /취소|낙찰자|결과공개|개찰결과/.test(raw)) return [];
    const age = Date.now() - Date.parse(published + "T00:00:00+09:00");
    if (age > 35 * 86400000) return [];
    const item: Opportunity = {
      id: "nia-" + id, title: plain(raw).replace(/^\[[^\]]+\]\s*/, ""),
      kind: /사전규격|사전공개/.test(raw) ? "사전규격" : "입찰",
      published, org: "한국지능정보사회진흥원", link: board + "View.do?bcIdx=" + id + "&cbIdx=78336",
      tag: "원문에서 입찰 참가 자격 확인", desc: "", keywords: "", category: "용역", deadline: "일정 원문 확인",
    };
    return classify(item).length ? [item] : [];
  });
  const resolved = await Promise.allSettled(candidates.map(withDetails));
  return resolved.map((result, i) => result.status === "fulfilled" ? result.value : candidates[i]);
}, ["nia-contracts-v1"], { revalidate: 1800 });

export async function GET() {
  const sources = await Promise.allSettled([business(), procurement()]);
  const unavailable = ["기업마당", "한국지능정보사회진흥원"].filter((_, i) => sources[i].status === "rejected");
  const projects = sources.flatMap(s => s.status === "fulfilled" ? s.value : []);
  return Response.json({ projects, unavailable }, {
    status: unavailable.length === 2 ? 502 : 200,
    headers: { "Cache-Control": unavailable.length ? "no-store" : "public, s-maxage=900, stale-while-revalidate=60" },
  });
}
