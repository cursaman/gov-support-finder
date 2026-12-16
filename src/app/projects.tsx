"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { abilities, defaults, recommend, regions, type Ability, type Opportunity, type Recommendation } from "./opportunities";
import { Icon } from "./icons";
import "./projects.css";

const key = "moabom.work.v1";
const sources = [
  ["기업마당", "https://www.bizinfo.go.kr/"],
  ["한국지능정보사회진흥원", "https://www.nia.or.kr/site/nia_kor/ex/bbs/List.do?cbIdx=78336"],
];

function Spark() {
  return <svg width="27" height="27" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true">
    <path d="M11 3Q12.5 14 22 15.5Q12 17 11 28Q9.5 17 0 15.5Q9 14 11 3Z"/>
    <path d="M22 0Q22.5 5.4 28 6Q22.5 7 22 13Q21 7 16 6Q21 5.4 22 0Z" fill="#9276ff"/>
  </svg>;
}

function OpportunityCard({ project: p }: { project: Recommendation }) {
  const early = p.kind === "사전규격";
  const date = p.closing ? p.closing.slice(0, 10).replaceAll("-", ".") + " " + p.closing.slice(11, 16) + " 마감"
    : early && p.days !== undefined ? "규격 공개 " + p.label : p.label;
  return <article className="work-card">
    <div className="work-meta">
      <span data-type={p.kind}>{p.kind}</span>
      <span>{p.region || (p.published ? "NIA" : "기업마당")}</span>
      <b>{early ? "본입찰 전" : p.upcoming ? "접수 예정" : p.status || "일정 확인"}</b>
    </div>
    <h3>{p.title}</h3>
    <div className="work-facts">
      <span><Icon name="building" size={16}/>{p.org}</span>
      <span><Icon name="calendar" size={16}/>{date}</span>
      {p.budget && <span>사업금액 {p.budget}원</span>}
    </div>
    <div className="work-reason">
      <strong><Spark/>{p.reason}</strong>
      <p>{p.advice}</p>
    </div>
    <details>
      <summary>추천 근거와 참여 조건 <Icon name="down" size={16}/></summary>
      <div>
        <p>{p.hits.map(h => (h.titleHit ? "공고명" : "공고 키워드") + "에 ‘" + h.word + "’ 표시").join(" · ")}</p>
        {p.hits.some(h => h.topic) && <p>AI 관련 사업의 운영·분석 업무입니다. AI 개발 과업이 포함되는지는 제안요청서에서 확인하세요.</p>}
        {early && <p>아직 입찰서를 받는 단계가 아닙니다. 규격 공개 후 본공고에서 일정과 자격을 확인하세요.</p>}
        {p.conditions && <p><b>공고상 대상</b> {p.conditions}</p>}
        {p.published && <p>게시일 {p.published}{p.bidNumber && " · 입찰번호 " + p.bidNumber}</p>}
        {p.published && !early && <p>원문에서 등록 업종, 공동수급 허용 여부와 제출 서류를 확인하세요.</p>}
      </div>
    </details>
    <a href={p.link} target="_blank" rel="noreferrer">{early ? "사전규격 보기" : "공식 공고 보기"}<Icon name="external" size={18}/></a>
  </article>;
}

export function Projects({ today }: { today: number }) {
  const [skills, setSkills] = useState<Ability[]>(defaults);
  const [region, setRegion] = useState("");
  const [filter, setFilter] = useState<Ability | "전체">("전체");
  const [projects, setProjects] = useState<Opportunity[]>([]);
  const [missing, setMissing] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [limit, setLimit] = useState(3);
  const [editing, setEditing] = useState<Ability[]>([]);
  const [area, setArea] = useState("");
  const [sessionOnly, setSessionOnly] = useState(false);
  const [now, setNow] = useState(Date.now);
  const modal = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? "null");
      const saved = abilities.filter(s => Array.isArray(stored?.skills) && stored.skills.includes(s));
      if (saved.length) setSkills(saved);
      if (regions.includes(stored?.region)) setRegion(stored.region);
    } catch { setSessionOnly(true); }
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/opportunities", { signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!Array.isArray(data.projects)) throw new Error();
        setProjects(data.projects);
        setMissing(data.unavailable);
      }).catch(() => {
        if (!controller.signal.aborted) setMissing(sources.map(([name]) => name));
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  const ranked = useMemo(() => recommend(projects, skills, region, today, now), [projects, skills, region, today, now]);
  const matches = filter === "전체" ? ranked : ranked.filter(p => p.hits.some(h => h.skill === filter));
  function edit() {
    setEditing(skills);
    setArea(region);
    modal.current?.showModal();
  }
  function save() {
    setRegion(area);
    setSkills(editing);
    setFilter("전체");
    setLimit(3);
    try {
      localStorage.setItem(key, JSON.stringify({ skills: editing, region: area }));
      setSessionOnly(false);
    } catch { setSessionOnly(true); }
    modal.current?.close();
  }

  return <section className="wrap work" id="projects" aria-labelledby="work-title">
    <div className="work-heading">
      <h2 id="work-title"><Spark/>맞춤 일감 {!loading && missing.length < 2 && <b aria-live="polite">{matches.length}</b>}</h2>
      <button onClick={edit}><Icon name="pin" size={16}/>{region || "전국"} · 내 업무 설정<Icon name="arrow" size={15}/></button>
    </div>
    <p>선택한 업무에 맞는 입찰, 수행사 모집, 연구개발 과제를 모았어요.</p>
    <div className="work-filters" role="group" aria-label="추천 일감 분야">
      {(["전체", ...skills] as const).map(s => <button key={s} aria-pressed={filter === s} onClick={() => { setFilter(s); setLimit(3); }}>{s}</button>)}
    </div>
    {sessionOnly && <p role="status">이 브라우저에서는 새로고침하면 설정이 초기화됩니다.</p>}
    {missing.length > 0 && !loading && <div className="work-error" role="alert">
      {missing.join(" · ")} 공고를 불러오지 못했습니다.
      <button onClick={() => { setLoading(true); setAttempt(attempt + 1); }}>다시 시도</button>
    </div>}
    {loading ? <div className="work-loading" role="status">내 업무에 맞는 프로젝트를 찾고 있어요…</div>
      : matches.length ? <>
        <div className="work-grid">
          {matches.slice(0, limit).map(project => <OpportunityCard key={project.id} project={project}/>)}
        </div>
        {matches.length > limit && <button className="more" onClick={() => setLimit(limit + 6)}>
          맞춤 일감 더 보기 <span>{limit} / {matches.length}</span><Icon name="down" size={17}/>
        </button>}
      </> : missing.length < 2 && <div className="work-loading">
        <span>현재 선택한 조건에 해당하는 수행 공고가 없습니다.</span>
        <button onClick={edit}>업무·지역 변경</button>
      </div>}
    <div className="work-source">
      <span>공고명과 키워드를 기준으로 추천합니다. 신청 자격과 마감 시각은 원문에서 확인하세요.</span>
      <div>{sources.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer">{name}<Icon name="external" size={14}/></a>)}</div>
    </div>
    <dialog ref={modal} aria-labelledby="work-settings" onClick={e => { if (e.currentTarget === e.target) modal.current?.close(); }}>
      <div className="sheet work-settings">
        <button className="close" aria-label="닫기" onClick={() => modal.current?.close()}><Icon name="close" size={24}/></button>
        <h2 id="work-settings">내 업무 설정</h2>
        <p>직접 맡을 수 있는 업무를 한 가지 이상 선택하세요.</p>
        <div className="skill-grid">
          {abilities.map(s => <button key={s} aria-pressed={editing.includes(s)} onClick={() =>
            setEditing(editing.includes(s) ? editing.filter(a => a !== s) : [...editing, s])}>
            <span>{editing.includes(s) ? "✓" : "+"}</span>{s}
          </button>)}
        </div>
        <p>AX 전환은 인공지능을 도입해 업무나 서비스를 바꾸는 사업입니다. 실증과 도입 컨설팅 관련 과제도 포함합니다.</p>
        <label>사업장 지역<select value={area} onChange={e => setArea(e.target.value)}>
          <option value="">전국 · 지역 제한 없이 보기</option>
          {regions.map(r => <option key={r}>{r}</option>)}
        </select></label>
        <p>다른 지역으로 명시된 기업마당 공고를 제외합니다. 지역 정보가 없는 공고와 NIA 입찰은 함께 표시됩니다.</p>
        <div className="actions">
          <button onClick={() => { setEditing(defaults); setArea(""); }}>기본값</button>
          <button className="primary" disabled={!editing.length} onClick={save}>맞춤 일감 보기</button>
        </div>
        <small>설정은 이 브라우저에만 저장됩니다.</small>
      </div>
    </dialog>
  </section>;
}
