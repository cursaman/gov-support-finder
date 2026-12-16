"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fields, Icon, Logo } from "./icons";
import { detailsFor, todayInKorea, type Listing, type Program } from "./programs";
import { Projects } from "./projects";

const bookmarkKey = "moabom.saved";
const pageSize = 12;
const views = ["지원사업 찾기", "마감 임박", "관심 공고"] as const;
type View = (typeof views)[number];

function Status({ item }: { item: Listing }) {
  const soon = item.days !== undefined && item.days >= 0 && item.days <= 7 && item.status !== "접수 예정";
  const field = fields.find(f => f.name === item.category) ?? fields[fields.length - 1];
  return <div className="badges">
    <span style={{ color: `color-mix(in srgb, ${field.color} 72%, #111936)`, backgroundColor: field.tint }}>{item.category}</span>
    {item.region && <span className="region">{item.region}</span>}
    {item.status && <span className={soon ? "urgent" : item.status === "마감" ? "expired" : "normal"}>{item.status}</span>}
  </div>;
}

function Bookmark({ active, toggle, title }: { active: boolean; toggle: () => void; title: string }) {
  return <button className="bookmark" aria-pressed={active} title={active ? "관심 공고에서 삭제" : "관심 공고에 저장"}
    aria-label={title + (active ? " 저장 해제" : " 저장")} onClick={toggle}>
    <Icon name="bookmark" filled={active} size={23}/>
  </button>;
}

function Info({ item }: { item: Listing }) {
  return <div className="info">
    <span><Icon name="building" size={17}/>{item.org}</span>
    <span><Icon name="calendar" size={17}/>{item.label}</span>
  </div>;
}

export default function Home() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [today, setToday] = useState(todayInKorea);
  const [saved, setSaved] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("전체");
  const [view, setView] = useState<View>("지원사업 찾기");
  const [order, setOrder] = useState("최신순");
  const [list, setList] = useState(false);
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<Listing | "guide" | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(bookmarkKey) ?? "[]");
      if (Array.isArray(ids)) setSaved(ids.filter(id => typeof id === "string"));
    } catch { /* Browsers may disable storage. */ }
    const timer = window.setInterval(() => setToday(todayInKorea()), 60000);
    function focusSearch(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.key === "Escape") setMenu(false);
    }
    window.addEventListener("keydown", focusSearch);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("keydown", focusSearch);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/programs", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Array.isArray(data.programs)) throw new Error();
      setPrograms(data.programs);
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    if (dialog) modal.current?.showModal();
  }, [dialog]);

  function toggle(id: string) {
    const next = saved.includes(id) ? saved.filter(key => key !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(bookmarkKey, JSON.stringify(next)); } catch { /* Session only. */ }
  }

  const items = useMemo(() => programs.map(p => detailsFor(p, today)), [programs, today]);
  const bookmarked = items.filter(p => saved.includes(p.id));
  const visible = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/);
    const filtered = items.filter(p => {
      if (view === "관심 공고" && !saved.includes(p.id)) return false;
      if (view === "마감 임박" && (p.days === undefined || p.days < 0 || p.days > 7 || p.status === "접수 예정")) return false;
      return (category === "전체" || p.category === category) && words.every(word => p.searchText.includes(word));
    });
    if (order === "마감순") {
      const rank = (p: Listing) => p.days === undefined ? Infinity : p.days < 0 ? Infinity : p.days;
      filtered.sort((a, b) => rank(a) - rank(b));
    } else if (order === "가나다순") {
      filtered.sort((a, b) => a.title.localeCompare(b.title, "ko"));
    }
    return filtered;
  }, [category, items, order, query, saved, view]);

  function changeView(next: View, term = "") {
    setMenu(false);
    setView(next);
    setCategory("전체");
    setQuery(term);
    setOrder(next === "마감 임박" ? "마감순" : "최신순");
    setPage(1);
  }

  function jump() {
    results.current?.scrollIntoView({ block: "start" });
  }

  function guide() {
    setMenu(false);
    setDialog("guide");
  }

  const hasFilters = !!query.trim() || category !== "전체";
  const heading = view === "지원사업 찾기" ? query.trim() ? "검색 결과" : "지원사업 공고" : view;
  const shown = visible.slice(0, page * pageSize);

  return <>
    <header id="home">
      <div className="wrap topbar">
        <div onClick={() => changeView("지원사업 찾기")}><Logo/></div>
        <nav className={menu ? "open" : ""} aria-label="주요 메뉴" id="navigation">
          <button aria-current={view === "지원사업 찾기" ? "page" : undefined}
            onClick={() => { changeView("지원사업 찾기"); jump(); }}>지원사업 찾기</button>
          <a href="#projects" onClick={() => setMenu(false)}>맞춤 일감</a>
          <button aria-current={view === "마감 임박" ? "page" : undefined}
            onClick={() => { changeView("마감 임박"); jump(); }}>마감 임박</button>
          <button onClick={guide}>이용 가이드</button>
        </nav>
        <button className="saved-link" aria-pressed={view === "관심 공고"}
          onClick={() => { changeView(view === "관심 공고" ? "지원사업 찾기" : "관심 공고"); jump(); }}>
          <Icon name="bookmark" size={19} filled={view === "관심 공고"}/>관심 공고 <b>{bookmarked.length}</b>
        </button>
        <button className="menu" aria-expanded={menu} aria-controls="navigation" aria-label="메뉴 열기 또는 닫기"
          onClick={() => setMenu(!menu)}><Icon name={menu ? "close" : "menu"} size={25}/></button>
      </div>
    </header>

    <main>
      <section className="hero" aria-label="지원사업 검색">
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <h1>내 사업에 딱 맞는<br/><em>정부지원사업</em> 찾기</h1>
            <form role="search" onSubmit={e => { e.preventDefault(); jump(); }}>
              <Icon name="search" size={25}/>
              <input ref={input} aria-label="사업명, 기관명, 키워드 검색" placeholder="사업명, 기관명, 키워드를 검색해 보세요"
                value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/>
              {query && <button className="clear" type="button" aria-label="검색어 지우기" onClick={() => {
                setQuery(""); setPage(1); input.current?.focus();
              }}><Icon name="close" size={18}/></button>}
              <button className="primary" type="submit">검색</button>
            </form>
            <div className="keywords">
              <strong>추천 검색어</strong>
              {["소상공인", "창업", "수출", "AI"].map(word =>
                <button key={word} onClick={() => { changeView("지원사업 찾기", word); jump(); }}>#{word}</button>)}
            </div>
          </div>
          <img className="hero-art" src="/discover.webp" width="960" height="640" fetchPriority="high" alt=""/>
        </div>
      </section>

      <Projects today={today}/>
      <section className="wrap catalog" ref={results} aria-label="지원사업 목록">
        <div className="fields" role="group" aria-label="지원 분야">
          {fields.map(field => <button key={field.name} aria-pressed={category === field.name}
            onClick={() => { setCategory(field.name); setPage(1); }}>
            <span style={{background: field.tint, color: field.color}}>
              <svg width="31" height="31" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">{field.art}</svg>
            </span>{field.name}
          </button>)}
        </div>
        <div className="results-header">
          <h2 aria-live="polite">{heading} {!loading && !error && <b>{visible.length}</b>}</h2>
          <div className="options">
            <label className="sort">
              <Icon name="sort" size={16}/>
              <select aria-label="공고 정렬" value={order} onChange={e => { setOrder(e.target.value); setPage(1); }}>
                <option>최신순</option><option>마감순</option><option>가나다순</option>
              </select>
              <Icon name="down" size={16}/>
            </label>
            <div className="display">
              <button aria-pressed={!list} aria-label="카드 보기" onClick={() => setList(false)}><Icon name="grid"/></button>
              <button aria-pressed={list} aria-label="목록 보기" onClick={() => setList(true)}><Icon name="list"/></button>
            </div>
          </div>
        </div>
        {(view !== "지원사업 찾기" || hasFilters) && <div className="applied">
          {view === "마감 임박" && <span>오늘부터 7일 이내 마감</span>}
          {view === "관심 공고" && <span>최근 공고 중 이 브라우저에 저장한 공고</span>}
          {query.trim() && <button onClick={() => { setQuery(""); setPage(1); }}>{query.trim()} <Icon name="close" size={15}/></button>}
          <button onClick={() => changeView("지원사업 찾기")}>전체 공고 보기</button>
        </div>}

        {loading ? <div className="cards" role="status" aria-label="공고를 불러오는 중">
          {[1,2,3].map(n => <div className="placeholder" key={n}/>)}
        </div> : error ? <div className="empty" role="alert">
          <strong>공고를 불러오지 못했습니다.</strong>
          <button onClick={() => { setLoading(true); setError(false); setRetry(retry + 1); }}>다시 시도</button>
          <a href="https://www.bizinfo.go.kr/" target="_blank" rel="noreferrer">기업마당에서 확인하기 ↗</a>
        </div> : !visible.length ? <div className="empty">
          <Icon name={view === "관심 공고" ? "bookmark" : "search"} size={32}/>
          <strong>{hasFilters ? "조건에 맞는 공고가 없습니다." : view === "관심 공고" ? "최근 공고 중 저장한 공고가 없습니다." :
            view === "마감 임박" ? "7일 이내에 마감하는 공고가 없습니다." : "현재 표시할 공고가 없습니다."}</strong>
          <button onClick={() => changeView("지원사업 찾기")}>전체 공고 보기</button>
        </div> : <>
          <div className={list ? "cards rows" : "cards"}>
            {shown.map(item => <article key={item.id} className="card">
              <Status item={item}/>
              <Bookmark active={saved.includes(item.id)} toggle={() => toggle(item.id)} title={item.title}/>
              <h3><button onClick={() => setDialog(item)} title={item.title}>{item.region ? item.title.slice(item.region.length + 2).trim() : item.title}</button></h3>
              <Info item={item}/>
            </article>)}
          </div>
          {shown.length < visible.length && <button className="more" onClick={() => setPage(page + 1)}>
            공고 더 보기 <span>{shown.length} / {visible.length}</span><Icon name="down" size={18}/>
          </button>}
        </>}
      </section>
    </main>

    <footer><div className="wrap foot">
      <Logo/>
      <p>기업마당에서 제공하는 최근 지원사업 공고 최대 100건을 안내합니다.<br/>신청 전 주관기관의 공식 공고에서 세부 조건을 확인해 주세요.</p>
      <button onClick={guide}>이용 가이드</button>
      <a href="https://www.bizinfo.go.kr/" target="_blank" rel="noreferrer">기업마당 <Icon name="external" size={16}/></a>
    </div></footer>
    <dialog ref={modal} aria-labelledby="detail-title" onClose={() => setDialog(null)}
      onClick={e => { if (e.target === e.currentTarget) modal.current?.close(); }}>
      <div className="sheet">
        <button className="close" aria-label="닫기" onClick={() => modal.current?.close()}><Icon name="close" size={24}/></button>
        {dialog === "guide" ? <>
          <h2 id="detail-title">이용 가이드</h2>
          <h3>맞춤 일감</h3><p>내 업무 설정에서 수행 분야와 사업장 지역을 고르세요. 기업마당의 수행사 모집·연구개발 과제와 한국지능정보사회진흥원의 최근 입찰 공고를 분야별로 선별합니다. 사전규격은 본입찰 전 검토 단계입니다.</p>
          <h3>지원사업 검색</h3><p>기업마당의 최근 공고 최대 100건에서 지역명, 사업명, 기관명이나 관심 키워드를 검색하세요. 분야 아이콘을 누르면 결과를 좁힐 수 있습니다.</p>
          <h3>마감일 확인</h3><p>마감 임박 메뉴에서 일주일 안에 마감하는 공고를 확인하세요. 남은 일수는 한국 날짜 기준입니다. 접수 종료 시각과 예산 소진 여부는 공식 공고에서 확인하세요.</p>
          <h3>관심 공고 저장</h3><p>공고의 북마크를 누르면 이 브라우저에 저장됩니다. 최근 100건에서 제외된 공고는 관심 공고에도 표시되지 않습니다.</p>
          <h3>지원 신청</h3><p>공고를 열고 공식 공고 보기를 누르면 기업마당에서 신청 방법과 제출 서류를 확인할 수 있습니다.</p>
        </> : dialog && <>
          <Status item={dialog}/>
          <h2 id="detail-title">{dialog.title}</h2>
          <Info item={dialog}/>
          <h3>지원 대상</h3><p>{dialog.tag}</p>
          <h3>사업 개요</h3>
          {dialog.desc.split("☞").filter(Boolean).map((line, i) => <p key={i}>{line.trim()}</p>)}
          <div className="actions">
            <Bookmark active={saved.includes(dialog.id)} title={dialog.title} toggle={() => toggle(dialog.id)}/>
            <a className="primary" href={dialog.link} target="_blank" rel="noreferrer">공식 공고 보기 <Icon name="external"/></a>
          </div>
        </>}
      </div>
    </dialog>
  </>;
}
