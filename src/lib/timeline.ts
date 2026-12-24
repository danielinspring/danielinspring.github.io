import { freelance, jobs } from '../data/profile';

/** One year axis for every career drawing on the page. It always ends with the year after the build. */
export const firstYear = 2016;
const today = new Date();
export const lastYear = today.getFullYear() + 1;
const span = (lastYear - firstYear) * 12;
const months = (value: string) => {
  const [y, m] = value.split('-').map(Number);
  return (y - firstYear) * 12 + (m - 1);
};
const now = (today.getFullYear() - firstYear) * 12 + today.getMonth() + 1;

export const years = Array.from({ length: lastYear - firstYear }, (_, i) => firstYear + i);
export const dot = (value: string) => value.replace('-', '.');

/** Oldest first. `x` and `w` are shares of the axis. */
export const steps = [...jobs].reverse().map((job, i) => {
  const from = months(job.start);
  const to = job.end ? months(job.end) + 1 : now;
  return { ...job, i, x: from / span, w: (to - from) / span };
});

/** The freelance years, which run beside the jobs. */
export const beside = {
  ...freelance,
  when: `${freelance.start} – ${freelance.end}`,
  x: months(`${freelance.start}-01`) / span,
  w: (months(`${freelance.end}-12`) + 1 - months(`${freelance.start}-01`)) / span,
};

/* Which jobs used what. Only technology used in two jobs or more makes the chart. */
const alias: Record<string, string> = { 'Kotlin Multiplatform': 'Kotlin', 'AWS EKS': 'AWS' };
const uses = new Map<string, typeof steps>();
for (const step of steps) {
  for (const raw of step.tech.split(', ')) {
    const name = alias[raw] ?? raw;
    uses.set(name, [...(uses.get(name) ?? []), step]);
  }
}
export const techs = [...uses].filter(([, list]) => list.length > 1).sort((a, b) => b[1].length - a[1].length || a[1][0].x - b[1][0].x);
