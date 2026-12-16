export type Program = {
  id: string;
  title: string;
  org: string;
  category: string;
  deadline: string;
  desc: string;
  keywords: string;
  tag: string;
  link: string;
};

const day = 86400000;

export function todayInKorea() {
  return Math.floor((Date.now() + 9 * 3600000) / day);
}

export function periodFor(period: string, today: number) {
  const dates = Array.from(period.matchAll(/(\d{4})[-./ ]*(\d{2})[-./ ]*(\d{2})/g));
  if (dates.length !== 2) {
    return { label: period, days: undefined, status: /상시/.test(period) ? "상시모집" : "" };
  }

  const [start, end] = dates.map(([, year, month, date]) =>
    Date.UTC(Number(year), Number(month) - 1, Number(date)) / day
  );
  const days = end - today;
  const status = days < 0 ? "마감" : start > today ? "접수 예정" : days === 0 ? "오늘 마감" : "D-" + days;
  const label = dates.map(([, y, m, d]) => [y, m, d].join(".")).join(" ~ ");
  return { label, days, status };
}

export function detailsFor(program: Program, today: number) {
  const prefix = program.title.match(/^\[([^\]]+)\]/)?.[1] || "";
  const region = /^(전국|서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|전남광주)$/.test(prefix) ? prefix : "";
  return {
    ...program,
    region,
    ...periodFor(program.deadline, today),
    searchText: [program.title, program.org, program.tag, program.category, program.keywords, program.desc]
      .join(" ").toLowerCase(),
  };
}

export type Listing = ReturnType<typeof detailsFor>;
