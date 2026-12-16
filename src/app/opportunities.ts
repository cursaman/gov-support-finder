import { detailsFor, type Program } from "./programs";

export const abilities = ["AI 개발", "AX 전환", "홈페이지 제작", "웹 운영·유지보수", "업무 자동화", "교육·컨설팅"] as const;
export type Ability = typeof abilities[number];
export const defaults: Ability[] = [...abilities.slice(0, 4)];

export type Opportunity = Program & {
  kind: "입찰" | "사전규격" | "수행사 모집" | "연구개발" | "주관기관";
  published?: string;
  closing?: string;
  starts?: string;
  budget?: string;
  bidNumber?: string;
  conditions?: string;
};

const signals: Record<Ability, RegExp> = {
  "AI 개발": /인공지능|생성형\s*AI|챗봇|머신러닝|딥러닝|자연어\s*처리|(?<![a-z])(?:ai|llm|rag|gpt)(?![a-z])/i,
  "AX 전환": /(?<![a-z])AX(?![a-z])|(?:AI|인공지능)\s*(?:대?전환|혁신|도입|내재화|적용|융합)|AI\s*transformation/i,
  "홈페이지 제작": /홈페이지|웹\s*(?:사이트|서비스|페이지|개발|구축|디자인|접근성)|누리집|포털|랜딩\s*페이지|쇼핑몰\s*(?:제작|개발|구축)/i,
  "웹 운영·유지보수": /홈페이지|누리집|웹사이트|플랫폼|포털|온라인\s*서비스|웹서비스/i,
  "업무 자동화": /(?:업무|문서|프로세스|사무)\s*(?:처리\s*)?자동화|(?<![a-z])RPA(?![a-z])|AI\s*에이전트|지능형\s*업무/i,
  "교육·컨설팅": /컨설팅|교육\s*(?:과정|기획|운영|위탁|용역)|강사\s*모집|역량\s*강화|수준\s*진단/,
};

export function asContract(p: Program): Opportunity | null {
  // Only use who is being recruited. A vendor mentioned in a benefit description is not a vacancy.
  const subject = p.title.replace(/\s+/g, "");
  if (/취소공고|공고취소|선정결과|모집결과/.test(subject)) return null;
  if (/수요기업|수혜기업|도입기업|지원받을|입점희망|교육생|수강생|참여기업모집/.test(subject)
    && !/(공급기업|수행기업|수행사|공급기관|수행기관)모집/.test(subject)) return null;
  let kind: Opportunity["kind"];
  if (/(공급기업|공급기관|수행기관|수행기업|수행업체|수행사(?!업)|용역업체|운영사(?!업)|공급사(?!업)|위탁기관|전문기관|컨설턴트|강사|전문가풀).{0,14}(모집|선정|등록|공모)/.test(subject)) kind = "수행사 모집";
  else if (/주관기관.{0,12}(모집|선정|공모)/.test(subject)) kind = "주관기관";
  else if (/(R&D|연구개발|기술개발).*(신규|과제|공모)|신규.*연구개발과제|실증과제.{0,10}(공모|모집|선정)/i.test(subject)) kind = "연구개발";
  else if (/입찰공고|용역입찰/.test(subject)) kind = "입찰";
  else return null;
  return { ...p, kind, conditions: p.desc.split("☞")[1]?.trim() || p.tag };
}

export function classify(p: Opportunity) {
  const maintenance = /유지[·ㆍ\s]?(관리|보수)|운영/.test(p.title);
  const building = /구축|고도화|제작|개편|개발|리뉴얼/.test(p.title);
  return abilities.flatMap(skill => {
    if (skill === "홈페이지 제작" && maintenance && !building) return [];
    if (skill === "웹 운영·유지보수" && !maintenance && !/관리/.test(p.title)) return [];
    const titleHit = p.title.match(signals[skill])?.[0];
    const tagHit = p.keywords.match(signals[skill])?.[0];
    const word = titleHit || tagHit;
    if (!word) return [];
    const topic = skill === "AI 개발" && (maintenance || /분석|조사|행사|세미나|박람회/.test(p.title)) && !building;
    return [{ skill, word, titleHit: !!titleHit, topic }];
  });
}

export function recommend(data: Opportunity[], skills: Ability[], region: string, today: number, now: number) {
  const ranked = data.flatMap(p => {
    const item = detailsFor(p, today);
    if ((item.days !== undefined && item.days < 0) || /접수종료|모집종료|마감된|신청마감/.test(p.deadline.replace(/\s/g, ""))) return [];
    if (p.closing && Date.parse(p.closing) <= now) return [];
    if (region && !p.published) {
      const prefix = p.title.match(/^\[([^\]]+)\]/)?.[1];
      const areas = (prefix || "").split(/[ㆍ·,/\s]+/).filter(a => regions.includes(a));
      const tags = p.keywords.split(",").map(s => s.trim()).filter(a => regions.includes(a));
      const locations = areas.length ? areas : tags;
      if (locations.length && !locations.includes(region)
        && !(locations.includes("전남광주") && ["전남", "광주"].includes(region))
        && !(region === "전남광주" && locations.some(a => ["전남", "광주"].includes(a)))) return [];
    }

    const hits = classify(p).filter(hit => skills.includes(hit.skill));
    if (!hits.length) return [];
    const score = hits.reduce((n, hit) => n + (hit.topic ? 1 : hit.titleHit ? 5 : 2), 0)
      + (p.kind === "입찰" || p.kind === "수행사 모집" ? 3 : 0)
      + (p.kind === "연구개발" && hits.some(h => h.skill === "AX 전환" && h.titleHit) ? 3 : 0)
      - (p.kind === "주관기관" && /대기업/.test(p.title) ? 2 : 0)
      + (item.region && item.region === region ? 2 : 0);
    const advice = p.kind === "사전규격" ? "제안요청서 초안을 검토하고 본입찰 일정을 확인하세요."
      : p.kind === "주관기관" ? "주관기관 규모와 협력사 구성 요건을 확인하세요."
      : p.kind === "연구개발" ? "연구개발기관 자격과 컨소시엄 구성이 필요한지 확인하세요."
      : p.kind === "입찰" ? "입찰 참가 자격과 실적 요건, 제안서 제출 시각을 확인하세요."
      : "공급사 등록 요건과 유사 프로젝트 실적 기준을 확인하세요.";
    const reason = hits.map(h => h.topic ? "AI 관련 운영·분석" : h.skill).join(" · ");
    const upcoming = p.starts ? Date.parse(p.starts) > now : item.status === "접수 예정";
    return [{ ...item, ...p, score, reason, advice, hits, upcoming }];
  }).sort((a,b) => b.score - a.score || (a.days ?? Infinity) - (b.days ?? Infinity));

  // Keep a matching AX project visible in the first row of mixed recommendations.
  const ax = ranked.findIndex(p => p.hits.some(h => h.skill === "AX 전환"));
  if (ax >= 3) ranked.splice(2, 0, ...ranked.splice(ax, 1));
  return ranked;
}

export const regions = "서울 부산 대구 인천 광주 대전 울산 세종 경기 강원 충북 충남 전북 전남 경북 경남 제주 전남광주".split(" ");
export type Recommendation = ReturnType<typeof recommend>[number];
