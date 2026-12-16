const strokes = {
  search: <><circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/></>,
  bookmark: <path d="M6.5 3h11A1.5 1.5 0 0 1 19 4.5V21l-7-4.6L5 21V4.5A1.5 1.5 0 0 1 6.5 3Z"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18m-13 5h2m4 0h2"/></>,
  building: <><path d="M2 21h20M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16m0-12h4v12M8 7h.5M12 7h.5M8 11h.5m3.5 0h.5M9 21v-5h2v5"/></>,
  down: <path d="m6 9 6 6 6-6"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  list: <path d="M4 6h.3M4 12h.3M4 18h.3M9 6h11M9 12h11M9 18h11"/>,
  grid: <>{[3,14].flatMap(x => [3,14].map(y => <rect key={x+"-"+y} x={x} y={y} width="7" height="7" rx="1.3"/>))}</>,
  external: <path d="M7 17 18 6M7 6h11v11"/>,
  pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/></>,
  arrow: <path d="m9 6 6 6-6 6"/>,
  sort: <path d="M8 5v14m-4-4 4 4 4-4m4 4V5m-4 4 4-4 4 4"/>,
  menu: <path d="M3 6h18M3 12h18M3 18h18"/>,
};

export function Icon({name, size=20, filled=false}: {name: keyof typeof strokes; size?: number; filled?: boolean}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{strokes[name]}</svg>;
}

export function Logo() {
  return <a className="brand" href="#home" aria-label="모아봄 홈">
    <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
      <path fill="#4164ff" d="M2 12a9 9 0 0 1 18 0v8h-9a9 9 0 0 1-9-8ZM2 29a9 9 0 0 0 18 0v-9h-9a9 9 0 0 0-9 9Z"/>
      <path fill="#815fff" d="M38 29a9 9 0 0 1-18 0v-9h9a9 9 0 0 1 9 9Z"/>
      <path fill="#668cff" d="M22 18v-6a10 10 0 0 1 10-10h6v6a10 10 0 0 1-10 10Z"/>
      <path fill="white" d="M20 12q0 8 8 8-8 0-8 8 0-8-8-8 8 0 8-8"/>
    </svg>모아봄
  </a>;
}

export const fields = [
  { name: "전체", color: "#4563f4", tint: "#edf1ff", art: <>
    {[4,18].flatMap(x => [4,18].map(y => <rect key={x+"-"+y} x={x} y={y} width="10.7" height="10.7" rx="3" />))}
  </> },
  { name: "창업", color: "#7354ef", tint: "#f2edff", art: <>
    <path d="M10 21C13 8 21 4 30 3c0 11-5 18-17 21Z"/><path d="m13 11-7 1-4 7 9-1m10 2-1 7-7 4 2-9" fill="#ae93ff"/>
    <circle cx="22" cy="11" r="3.3" fill="white"/><path d="M10 24q-5-1-6 6 7-1 6-6" fill="#ffae35"/>
  </> },
  { name: "금융", color: "#15996d", tint: "#e6f8ef", art: <>
    <rect x="3" y="8" width="26" height="18" rx="4"/><path fill="#70d9ae" d="M4 10V8q0-2 3-2l15-3q3 0 3 3v4"/><rect x="18" y="13" width="13" height="9" rx="3" fill="#64d7a7"/><circle cx="22" cy="17.5" r="1.6" fill="white"/>
  </> },
  { name: "기술", color: "#2581ed", tint: "#e9f4ff", art: <>
    <path d="M5 13a11 11 0 1 1 19 7l-3 4H11l-3-4a11 11 0 0 1-3-7"/><path d="M12 27h8m-6 3h4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><path d="M16 24v-7l-4-4m4 4 4-4" stroke="white" strokeWidth="2.4" strokeLinecap="round" fill="none"/>
  </> },
  { name: "인력", color: "#ff8447", tint: "#fff1e7", art: <>
    <g fill="#ffb683"><circle cx="23" cy="11" r="5"/><path d="M15 26v-3a8 7 0 0 1 16 0v3Z"/></g><circle cx="12" cy="10" r="6"/><path d="M2 27v-2a10 8 0 0 1 20 0v2Z"/>
  </> },
  { name: "수출", color: "#0ba6b3", tint: "#e4f8fa", art: <>
    <circle cx="16" cy="16" r="13"/><g fill="none" stroke="white" strokeWidth="1.8"><ellipse cx="16" cy="16" rx="6" ry="13"/><path d="M3 16h26M6 8q10 5 20 0M6 24q10-5 20 0"/></g>
  </> },
  { name: "내수", color: "#ec5e80", tint: "#ffedf2", art: <>
    <path d="M5 11h22v16q0 2-2 2H7q-2 0-2-2"/><path d="M6 5h20l5 8q-3 7-8 1-4 6-7 0-4 6-8 0-5 5-7-1Z" fill="#ff9fb1"/><path d="M12 29v-7q0-2 2-2h4q2 0 2 2v7" fill="white"/>
  </> },
  { name: "경영", color: "#546c95", tint: "#edf1fa", art: <>
    <path stroke="currentColor" strokeWidth="3" fill="none" d="M11 9V6q0-2 2-2h6q2 0 2 2v3"/><rect x="2" y="8" width="28" height="20" rx="4"/><path d="M2 12q0-4 4-4h20q4 0 4 4v4q-14 6-28 0Z" fill="#849ec9"/><rect x="14" y="16" width="4" height="6" rx="1.5" fill="white"/>
  </> },
  { name: "기타", color: "#8a8ea5", tint: "#f2f3f7", art: <>
    {[6,16,26].map(x=><circle key={x} cx={x} cy="16" r="3.4"/>)}
  </> },
];
