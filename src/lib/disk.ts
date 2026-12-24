import { device, facts, freelance, jobs, profile, proofs, works } from '../data/profile';
import { dot, techs } from './timeline';

/* The terminal's files, written from the same records as the page. */
export interface File { kind: 'file'; name: string; date: string; text: string; run?: 'calls'; link?: string }
export interface Dir { kind: 'dir'; name: string; date: string; about?: string; items: Node[] }
export type Node = File | Dir;

const md = (...parts: (string | false)[]) => parts.filter(Boolean).join('\n\n');
const list = (items: string[]) => items.map((i) => `- ${i}`).join('\n');
const month = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export const folder = (job: { id: string; start: string }) => `${job.start.slice(0, 4)}-${job.id}`;

export const makeDisk = (today = new Date()): Dir => {
  const now = month(today);
  const file = (name: string, text: string, date = now): File => ({ kind: 'file', name, date, text });
  const dir = (name: string, items: Node[], date = now, about?: string): Dir => ({ kind: 'dir', name, date, about, items });

  const career = jobs.map((job) => {
    const at = job.end ?? now;
    const made = Object.entries(works).filter(([, w]) => w.job === job.id);
    const items: Node[] = [
      file('README.md', md(`# ${job.built}`, list([
        `회사: ${job.company}`,
        `직책: ${job.role}`,
        `기간: ${dot(job.start)} – ${job.end ? dot(job.end) : '현재'}`,
        `근무: ${job.place}`,
      ])), at),
      ...(job.points.length ? [file('work.md', md('# 한 일', list([...job.points, ...(job.result ? [job.result] : [])])), at)] : []),
      file('stack.md', md('# 사용한 기술', list(job.tech.split(', '))), at),
      ...made.map(([id, w]) => file(`${id}.md`, md(`# ${w.title}`, w.body, `> ${w.check}`, `기술: ${w.tech}`, `그림 보기: \`open ${id}\``), at)),
    ];
    if (made.some(([id]) => id === 'calls')) {
      items.push({ ...file('calls.sh', `#!/bin/bash\n# 그룹 통화 ${works.calls.count}번을 연속으로 건 시험 기록을 다시 그립니다.\nfor n in $(seq 1 ${works.calls.count}); do\n  call --group && printf "■"\ndone`, at), run: 'calls' });
    }
    return dir(folder(job), items, at, job.domain);
  });
  const { end } = freelance;
  career.push(dir(folder(freelance), [
    file('README.md', md(`# ${freelance.built}`, list([`기간: ${freelance.start} – ${end}`])), end),
    file('work.md', md('# 한 일', list(freelance.points)), end),
    file('stack.md', md('# 사용한 기술', list(freelance.tech.split(', '))), end),
  ], end, freelance.domain));

  const home = dir('daniel', [
    file('README.md', md(`# ${profile.name}`, '서버부터 손에 쥐는 기기까지 만드는 소프트웨어 엔지니어입니다.', list(proofs.map((p) => p.text)))),
    dir('career', career, now, '회사별 경력'),
    file('about.md', md('# 소개', ...facts.map((f) => md(`## ${f.name}`, list(f.lines.map((l) => l.replaceAll('\u00a0', ' '))))))),
    file('contact.md', md('# 연락처', list([`메일: ${profile.email}`, `GitHub: ${profile.github}`]))),
    file('device.md', md(...device.map((d, i) => md(`${i ? '##' : '#'} ${d.title}`, d.body, !!d.tech && `기술: ${d.tech}`)), '3D로 보기: `open device`')),
    { ...file('resume.pdf', ''), link: '/resume.pdf' },
    file('skills.md', md('# 여러 회사에서 쓴 기술', list(techs.map(([name, used]) => `${name}: ${used.map((u) => u.company).join(', ')}`)))),
  ]);
  return dir('', [dir('home', [home])]);
};
