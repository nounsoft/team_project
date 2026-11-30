/** 한국 시간 기준 오늘 날짜 "YYYY-MM-DD" */
export const todayKst = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());

export const fromDateString = (s) => new Date(`${s}T00:00:00.000Z`);

export const toDateString = (d) => d.toISOString().slice(0, 10);
