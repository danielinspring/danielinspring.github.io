import { freelance, jobs, profile } from '../data/profile';
import { folder, makeDisk, type Dir, type File, type Node } from './disk';
import { dot } from './timeline';

/* A small shell over the career files. It knows nothing about the page: it takes a line and returns lines. */

/** `run` is a command that a click on the text types and runs. */
export interface Span { t: string; c?: 'dir' | 'exe' | 'head' | 'dim' | 'now' | 'hit' | 'err' | 'step' | 'tread'; run?: string }
export type Line = Span[];
export type Effect = { do: 'clear' } | { do: 'open'; id: string } | { do: 'save'; href: string } | { do: 'calls' };
export interface Result { lines: Line[]; effect?: Effect }

interface Input { args: string[]; raw: string; stdin: string[] | null; last: boolean; cols: number }
interface Output { out: Line[]; err: Line[]; effect?: Effect }
type Command = (input: Input) => Output | Promise<Output>;

const plain = (text: string): Line => [{ t: text }];
export const flat = (line: Line) => line.map((s) => s.t).join('');
/** Hangul and other wide characters take two cells. */
export const cells = (text: string) => [...text].reduce((n, ch) => n + (/[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\uff00-\uff60■□▪—]/.test(ch) ? 2 : 1), 0);
const bytes = (text: string) => new TextEncoder().encode(text).length;

/** Markdown keeps its marks, as `cat` would show it; headings and quotes only change colour. */
const markdown = (text: string): Line[] => text.split('\n').map((l) => {
  if (/^#+ /.test(l)) return [{ t: l, c: 'head' }];
  if (l.startsWith('> ')) return [{ t: l, c: 'now' }];
  const open = l.match(/^(.*`)(open \w+)(`.*)$/);
  return open ? [{ t: open[1] }, { t: open[2], c: 'dir', run: open[2] }, { t: open[3] }] : plain(l);
});

const places: Record<string, string> = {
  career: 'career', work: 'work', works: 'work', device: 'device', personal: 'personal', skills: 'skills', contact: 'contact',
  calls: 'calls', farm: 'farm', chat: 'chat', sdk: 'sdk', cloud: 'cloud', top: 'top',
};

export const helpRows: [string, string][] = [
  ['ls, cd, pwd, tree', '폴더 살펴보기'],
  ['cat, head, tail', '파일 읽기'],
  ['grep, find, wc, sort', '찾고 세기'],
  ['git log', '경력을 커밋 기록으로 보기'],
  ['neofetch', '한눈에 보는 프로필'],
  ['calls', '통화 100번 기록 다시 그리기'],
  ['open 이름', '페이지에서 그림 보기'],
  ['open resume.pdf', '경력 PDF 받기'],
  ['encrypt 문장', '브라우저에서 암호화하기'],
  ['history, clear', '지난 명령, 화면 지우기'],
];

export class Shell {
  readonly root: Dir;
  readonly home = ['home', 'daniel'];
  cwd: string[];
  before: string[];
  readonly history: string[] = [];

  constructor(readonly today = new Date()) {
    this.root = makeDisk(today);
    this.cwd = [...this.home];
    this.before = [...this.home];
    for (const [name, to] of Object.entries(this.same)) {
      const command = this.commands[to];
      this.commands[name] = name === 'll' ? (i) => command({ ...i, args: ['-l', ...i.args] })
        : to === 'rm' ? () => bad(`${name}: 읽기 전용 파일 시스템입니다.`) : command;
    }
  }

  /** Years and months since the first job, as a version number. */
  get version() {
    const [y, m] = jobs[jobs.length - 1].start.split('-').map(Number);
    const months = (this.today.getFullYear() - y) * 12 + this.today.getMonth() + 1 - m;
    return `${Math.floor(months / 12)}.${months % 12}`;
  }

  get where() {
    const path = '/' + this.cwd.join('/');
    const home = '/' + this.home.join('/');
    return path === home || path.startsWith(home + '/') ? '~' + path.slice(home.length) : path;
  }

  get files() {
    const count = (d: Dir): number => d.items.reduce((n, i) => n + (i.kind === 'dir' ? count(i) : 1), 0);
    return count(this.root);
  }

  private parts(path: string) {
    const from = path.startsWith('/') ? [] : /^~(\/|$)/.test(path) ? [...this.home] : [...this.cwd];
    for (const p of path.replace(/^~/, '').split('/')) {
      if (p === '..') from.pop();
      else if (p && p !== '.') from.push(p);
    }
    return from;
  }

  private at(parts: string[]): Node | undefined {
    let node: Node | undefined = this.root;
    for (const p of parts) node = node?.kind === 'dir' ? node.items.find((i) => i.name === p) : undefined;
    return node;
  }

  private find(path: string) {
    const node = this.at(this.parts(path));
    return node?.kind === 'file' && path.endsWith('/') ? undefined : node;
  }

  /** The way to write a place from anywhere, for clicks. */
  private abs(parts: string[]) {
    const inHome = this.home.every((p, i) => parts[i] === p);
    return inHome ? ['~', ...parts.slice(2)].join('/') : '/' + parts.join('/');
  }

  private span(node: Node, parts: string[], name = node.name): Span {
    const path = this.abs(parts);
    if (node.kind === 'dir') return { t: name + '/', c: 'dir', run: `ls ${path}` };
    if (node.link) return { t: name, c: 'exe', run: `open ${path}` };
    return node.run ? { t: name + '*', c: 'exe', run: `bash ${path}` } : { t: name, run: `cat ${path}` };
  }

  private expand(pattern: string): string[] {
    const from = pattern.startsWith('/') ? '/' : /^~\//.test(pattern) ? '~/' : '';
    let found = [from];
    for (const part of pattern.slice(from.length).split('/').filter(Boolean)) {
      const match = new RegExp('^' + part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replaceAll('?', '.') + '$');
      found = found.flatMap((base) => {
        if (!/[*?]/.test(part)) return this.find(base + part) ? [base + part + '/'] : [];
        const node = this.find(base || '.');
        return node?.kind === 'dir' ? node.items.filter((i) => match.test(i.name)).map((i) => base + i.name + '/') : [];
      });
    }
    return found.map((f) => f.replace(/\/$/, '')).filter(Boolean).sort();
  }

  /** Words, with quotes honoured and patterns filled in, split by |, && and ;. */
  private parse(line: string) {
    const tokens = [...line.matchAll(/(&&|\|\||[|;<>])|((?:"[^"]*"|'[^']*'|\\.|[^\s"'|;<>&\\]|&(?!&))+)/g)];
    const jobsInLine: { stages: string[][]; join: string }[] = [{ stages: [[]], join: ';' }];
    let redirect = false;
    for (const [, op, word] of tokens) {
      const job = jobsInLine[jobsInLine.length - 1];
      if (op === '|') job.stages.push([]);
      else if (op === '>' || op === '<') redirect = true;
      else if (op) jobsInLine.push({ stages: [[]], join: op });
      else {
        const quoted = /["']/.test(word);
        const value = word.replace(/"([^"]*)"|'([^']*)'|\\(.)/g, (_, a, b, c) => a ?? b ?? c);
        const filled = !quoted && /[*?]/.test(value) ? this.expand(value) : [];
        job.stages[job.stages.length - 1].push(...(filled.length ? filled : [value]));
      }
    }
    return { jobsInLine, redirect };
  }

  async run(line: string, cols = 80): Promise<Result> {
    const typed = line.trim();
    if (!typed) return { lines: [] };
    this.history.push(typed);
    const { jobsInLine, redirect } = this.parse(typed);
    if (redirect) return { lines: [[{ t: 'bash: 읽기 전용 파일 시스템이라 파일에 쓸 수 없습니다.', c: 'err' }]] };
    if (jobsInLine.some((j) => j.stages.length > 1 && j.stages.some((s) => !s.length))) return { lines: bad('bash: | 앞뒤에 명령이 하나씩 있어야 합니다. 예: ls | wc -l').err };
    const lines: Line[] = [];
    let effect: Effect | undefined;
    let failed = false;
    for (const { stages, join } of jobsInLine) {
      if (!stages[0].length) continue;
      if ((join === '&&' && failed) || (join === '||' && !failed)) continue;
      let stdin: string[] | null = null;
      for (const [i, [name, ...args]] of stages.entries()) {
        const last = i === stages.length - 1;
        const result: Output = await this.call(name ?? '', { args, raw: typed, stdin, last, cols });
        lines.push(...result.err);
        failed = result.err.length > 0;
        effect = result.effect ?? effect;
        if (result.effect?.do === 'clear') lines.length = 0;
        if (last) lines.push(...result.out);
        stdin = result.out.map(flat);
      }
    }
    return { lines, effect };
  }

  private async call(name: string, input: Input): Promise<Output> {
    const command = Object.hasOwn(this.commands, name) ? this.commands[name] : undefined;
    if (command) return command(input);
    if (name.includes('/')) return this.start(name);
    const near = Object.keys(this.commands).filter((c) => !(c in this.same)).find((c) => c.length > 1 && (distance(c, name) === 1 || [...c].sort().join() === [...name].sort().join()));
    const err: Line = [{ t: `${name}: 명령을 찾을 수 없습니다. `, c: 'err' }, { t: near ?? 'help', c: 'dir', run: near ?? 'help' }];
    err.push({ t: near ? ' 명령을 찾으셨나요?' : '를 입력하면 쓸 수 있는 명령이 나옵니다.', c: 'err' });
    return { out: [], err: [err] };
  }

  private start(path: string): Output {
    const node = this.find(path);
    if (!node) return bad(`bash: ${path}: 그런 파일이나 디렉터리가 없습니다`);
    if (node.kind === 'dir') return bad(`bash: ${path}: 디렉터리입니다`);
    if (!node.run) return bad(`bash: ${path}: 실행할 수 없는 파일입니다. cat으로 읽어 보세요.`);
    return { out: [], err: [], effect: { do: node.run } };
  }

  /** Files named in the arguments, or what came through the pipe. */
  private read(name: string, paths: string[], stdin: string[] | null) {
    const err: Line[] = [];
    const files: { path: string; file: File }[] = [];
    for (const path of paths) {
      const node = this.find(path);
      if (!node) err.push(...bad(`${name}: ${path}: 그런 파일이나 디렉터리가 없습니다`).err);
      else if (node.kind === 'dir') err.push(...bad(`${name}: ${path}: 디렉터리입니다`).err);
      else if (node.link) err.push(...bad(`${name}: ${path}: 글로 읽을 수 없는 파일입니다. open ${path}로 받아 보세요.`).err);
      else files.push({ path, file: node });
    }
    const lines = paths.length ? files.flatMap((f) => f.file.text.split('\n')) : (stdin ?? []);
    if (!paths.length && !stdin) err.push(...bad(`${name}: 파일 이름을 함께 적어 주세요. 예: ${name} ~/README.md`).err);
    return { files, lines, err };
  }

  private walk(node: Node, parts: string[], visit: (node: Node, parts: string[]) => void) {
    visit(node, parts);
    if (node.kind === 'dir') node.items.forEach((i) => this.walk(i, [...parts, i.name], visit));
  }

  private readonly commands: Record<string, Command> = {
    help: ({ cols }) => {
      const wide = cols >= 56;
      const out: Line[] = helpRows.flatMap(([names, what]) => wide
        ? [[{ t: names + ' '.repeat(Math.max(2, 24 - cells(names))), c: 'dir' as const }, { t: what }]]
        : [[{ t: names, c: 'dir' as const }], [{ t: '  ' + what }]]);
      out.push(plain(''), plain('Tab은 이름을 완성하고, ↑는 지난 명령을 불러옵니다.'), plain('명령을 |로 이을 수 있습니다. 예:'));
      out.push([{ t: '  ' }, { t: 'grep -r Kubernetes ~/career | wc -l', c: 'dir', run: 'grep -r Kubernetes ~/career | wc -l' }]);
      return ok(out);
    },

    ls: ({ args, last }) => {
      const { flags, rest } = options(args);
      const out: Line[] = [];
      const err: Line[] = [];
      const targets = rest.length ? rest : ['.'];
      const loose: { node: Node; parts: string[]; name: string }[] = [];
      const show = (entries: { node: Node; parts: string[]; name: string }[]) => {
        if (flags.has('l')) {
          const weigh = (n: Node) => n.kind === 'dir' ? String(n.items.length) : n.link ? 'PDF' : String(bytes(n.text));
          const size = Math.max(...entries.map((e) => weigh(e.node).length));
          out.push(...entries.map(({ node, parts, name }): Line => [
            { t: `${node.kind === 'dir' ? 'drwxr-xr-x' : node.run ? '-rwxr-xr-x' : '-rw-r--r--'} ${weigh(node).padStart(size)} ${node.date.padEnd(7)} `, c: 'dim' },
            this.span(node, parts, name),
          ]));
        } else if (last) {
          out.push(entries.flatMap(({ node, parts, name }, i) => [...(i ? [{ t: '  ' }] : []), this.span(node, parts, name)]));
        } else out.push(...entries.map((e) => plain(e.name)));
      };
      const folders: { path: string; node: Dir; parts: string[] }[] = [];
      for (const path of targets) {
        const node = this.find(path);
        const parts = this.parts(path);
        if (!node) err.push(...bad(`ls: ${path}: 그런 파일이나 디렉터리가 없습니다`).err);
        else if (node.kind === 'file') loose.push({ node, parts, name: path });
        else folders.push({ path, node, parts });
      }
      if (loose.length) show(loose);
      folders.forEach(({ path, node, parts }, i) => {
        if (targets.length > 1) out.push(...(i || loose.length ? [plain('')] : []), plain(`${path}:`));
        show(node.items.map((n) => ({ node: n, parts: [...parts, n.name], name: n.name })));
      });
      return { out, err };
    },

    cd: ({ args }) => {
      const path = args[0] ?? '~';
      const parts = path === '-' ? this.before : this.parts(path);
      const node = this.at(parts);
      if (!node) return bad(`cd: ${path}: 그런 파일이나 디렉터리가 없습니다`);
      if (node.kind === 'file') return bad(`cd: ${path}: 디렉터리가 아닙니다`);
      this.before = this.cwd;
      this.cwd = [...parts];
      return ok([]);
    },

    pwd: () => ok([plain('/' + this.cwd.join('/'))]),

    cat: ({ args, stdin }) => {
      const { rest, flags } = options(args);
      const { files, lines, err } = this.read('cat', rest, stdin);
      let out = rest.length ? files.flatMap(({ file }, i) => [...(i ? [plain('')] : []), ...(file.run ? file.text.split('\n').map(plain) : markdown(file.text))]) : lines.map(plain);
      if (flags.has('n')) out = out.map((l, i) => [{ t: `${String(i + 1).padStart(4)}  `, c: 'dim' }, ...l]);
      return { out, err };
    },

    head: (input) => this.cut('head', input),
    tail: (input) => this.cut('tail', input),

    tree: ({ args }) => {
      const { rest, values } = options(args, ['L']);
      const depth = Number(values.L ?? 9);
      const path = rest[0] ?? '.';
      const top = this.find(path);
      if (!top) return bad(`tree: ${path}: 그런 파일이나 디렉터리가 없습니다`);
      if (top.kind === 'file') return ok([plain(path)]);
      const out: Line[] = [[this.span(top, this.parts(path), path.replace(/\/$/, ''))]];
      const branch = (dir: Dir, parts: string[], lead: string, level: number) => dir.items.forEach((node, i) => {
        const end = i === dir.items.length - 1;
        const here = [...parts, node.name];
        const line: Line = [{ t: `${lead}${end ? '└─ ' : '├─ '}`, c: 'dim' }, this.span(node, here)];
        if (node.kind === 'dir' && node.about) line.push({ t: `  ${node.about}` });
        out.push(line);
        if (node.kind === 'dir' && level < depth) branch(node, here, lead + (end ? '   ' : '│  '), level + 1);
      });
      branch(top, this.parts(path), '', 1);
      return ok(out);
    },

    find: ({ args }) => {
      const at = args[0] && !args[0].startsWith('-') ? args[0] : '.';
      const wanted = args[args.indexOf('-name') + 1];
      const kind = args.includes('-type') ? args[args.indexOf('-type') + 1] : '';
      const top = this.find(at);
      if (!top) return bad(`find: ${at}: 그런 파일이나 디렉터리가 없습니다`);
      const match = args.includes('-name') && wanted ? glob(wanted) : null;
      const out: Line[] = [];
      const base = this.parts(at);
      this.walk(top, base, (node, parts) => {
        if ((match && !match.test(node.name)) || (kind && kind !== (node.kind === 'dir' ? 'd' : 'f'))) return;
        out.push([{ ...this.span(node, parts), t: [at.replace(/\/$/, ''), ...parts.slice(base.length)].join('/') }]);
      });
      return ok(out);
    },

    grep: ({ args, stdin }) => {
      const { flags, rest } = options(args);
      const [pattern, ...paths] = rest;
      if (!pattern) return bad('grep: 찾을 낱말을 적어 주세요. 예: grep -r Rust ~/career');
      let match: RegExp;
      try { match = new RegExp(pattern, flags.has('i') ? 'gi' : 'g'); } catch { match = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags.has('i') ? 'gi' : 'g'); }
      const err: Line[] = [];
      const from: { path: string; parts: string[]; lines: string[] }[] = [];
      const deep = flags.has('r') || flags.has('R');
      for (const path of paths.length ? paths : deep ? ['.'] : []) {
        const node = this.find(path);
        const base = this.parts(path);
        if (!node) err.push(...bad(`grep: ${path}: 그런 파일이나 디렉터리가 없습니다`).err);
        else if (node.kind === 'dir' && !deep) err.push(...bad(`grep: ${path}: 디렉터리입니다. 안까지 찾으려면 -r을 붙여 주세요.`).err);
        else this.walk(node, base, (n, parts) => {
          if (n.kind === 'file') from.push({ path: [path.replace(/\/$/, ''), ...parts.slice(base.length)].join('/').replace(/^\.\//, ''), parts, lines: n.text.split('\n') });
        });
      }
      if (!paths.length && !deep) {
        if (!stdin) return bad('grep: 찾을 파일을 적어 주세요. 예: grep -r Rust ~/career');
        from.push({ path: '', parts: [], lines: stdin });
      }
      const named = from.length > 1 || deep;
      const out: Line[] = [];
      for (const { path, parts, lines } of from) {
        const link: Span = { t: path, c: 'dir', run: `cat ${this.abs(parts)}` };
        const hits = lines.map((l, i) => ({ l, i })).filter(({ l }) => (l.search(match) >= 0) !== flags.has('v'));
        if (flags.has('l')) { if (hits.length) out.push([link]); continue; }
        if (flags.has('c')) { out.push([...(named ? [link, { t: ':' }] : []), { t: String(hits.length) }]); continue; }
        for (const { l, i } of hits) {
          const line: Line = named ? [link, { t: ':', c: 'dim' }] : [];
          if (flags.has('n')) line.push({ t: `${i + 1}:`, c: 'dim' });
          let done = 0;
          if (!flags.has('v')) for (const m of l.matchAll(match)) {
            if (!m[0]) continue;
            line.push({ t: l.slice(done, m.index) }, { t: m[0], c: 'hit' });
            done = m.index + m[0].length;
          }
          line.push({ t: l.slice(done) });
          out.push(line.filter((s) => s.t));
        }
      }
      return { out, err };
    },

    wc: ({ args, stdin }) => {
      const { flags, rest } = options(args);
      const { files, lines, err } = this.read('wc', rest, stdin);
      const count = (ls: string[], name: string) => {
        const all = [ls.length, ls.join(' ').split(/\s+/).filter(Boolean).length, bytes(ls.join('\n'))];
        const picked = flags.size ? [flags.has('l') && all[0], flags.has('w') && all[1], (flags.has('c') || flags.has('m')) && all[2]].filter((n) => n !== false) : all;
        return plain([...picked, name].filter((v) => v !== '').join(' '));
      };
      if (err.length && !files.length) return { out: [], err };
      const out = rest.length ? files.map((f) => count(f.file.text.split('\n'), f.path)) : [count(lines, '')];
      if (files.length > 1) out.push(count(files.flatMap((f) => f.file.text.split('\n')), '합계'));
      return { out, err };
    },

    sort: ({ args, stdin }) => {
      const { flags, rest } = options(args);
      const { lines, err } = this.read('sort', rest, stdin);
      let out = [...lines].sort((a, b) => a.localeCompare(b, 'ko'));
      if (flags.has('u')) out = [...new Set(out)];
      if (flags.has('r')) out.reverse();
      return { out: out.map(plain), err };
    },

    echo: ({ args }) => ok([plain(args.join(' '))]),

    git: ({ args }) => {
      if (args[0] === 'status') return ok([plain('현재 브랜치 main'), plain(`커밋할 사항이 없습니다. 지금은 ${jobs[0].company}에서 일하고 있습니다.`)]);
      if (args[0] !== 'log') return bad('git: log와 status만 준비했습니다. git log를 입력해 보세요.');
      const out: Line[] = [];
      jobs.forEach((job, i) => {
        const side = !!job.partTime;
        const line: Line = [{ t: side ? '| * ' : '* ', c: 'dim' }, { t: hash(job.id), c: 'step' }, { t: ' ' }];
        if (!i) line.push({ t: '(HEAD -> main) ', c: 'now' });
        line.push({ t: `${dot(job.start)} ` }, { t: job.domain, c: 'dir', run: `cat ~/career/${folder(job)}/README.md` }, { t: `, ${job.company}${side ? ' (파트타임)' : ''}` });
        out.push(line);
        if (side) out.push([{ t: '|/', c: 'dim' }]);
      });
      out.push([{ t: '| * ', c: 'dim' }, { t: hash(freelance.id), c: 'step' }, { t: ` ${freelance.start} – ${freelance.end} ` }, { t: freelance.domain, c: 'dir', run: `cat ~/career/${folder(freelance)}/README.md ~/career/${folder(freelance)}/work.md` }, { t: `, ${freelance.points.length}건` }], [{ t: '|/', c: 'dim' }]);
      return ok(out);
    },

    neofetch: ({ cols }) => {
      const high = jobs.length;
      const art: Line[] = Array.from({ length: high + 1 }, (_, r) => {
        const level = high - r;
        return [...jobs].reverse().map((job, i): Span => i === level ? { t: '▄▄', c: job.end ? 'tread' : 'now' } : { t: i > level ? '██' : '  ', c: 'step' });
      }).slice(1);
      const [y, m] = jobs[high - 1].start.split('-').map(Number);
      const months = (this.today.getFullYear() - y) * 12 + this.today.getMonth() + 1 - m;
      const rows: [string, string][] = [
        ['이름', `${profile.name} (${profile.nameEn})`],
        ['OS', `DANIEL/OS ${this.version}`],
        ['가동 시간', `${Math.floor(months / 12)}년 ${months % 12}개월, ${dot(jobs[high - 1].start)}부터`],
        ['지금', `${jobs[0].company}, ${jobs[0].role}`],
        ['경력', `회사 ${high}곳`],
        ['언어', 'Kotlin, TypeScript, Rust, Python, C, Go'],
        ['서버', 'Spring Boot, Kubernetes, AWS, Terraform'],
        ['메모리', '640K면 충분합니다'],
      ];
      const info: Line[] = [[{ t: 'guest@daniel', c: 'head' }], ...rows.map(([k, v]): Line => [{ t: `${k}: `, c: 'step' }, { t: v }])];
      const width = high * 2;
      if (cols < width + 48) return ok([...art, plain(''), ...info]);
      return ok(Array.from({ length: Math.max(art.length, info.length) }, (_, i) => [...(art[i] ?? plain(' '.repeat(width))), { t: '    ' }, ...(info[i] ?? [])]));
    },

    open: ({ args }) => {
      const name = (args[0] ?? '').replace(/\/$/, '').split('/').pop()!.replace(/\.md$/, '');
      if (!name) return bad(`open: 이름을 적어 주세요. 예: open calls`);
      if (name === 'resume.pdf') return { out: [plain('경력 PDF를 받습니다.')], err: [], effect: { do: 'save', href: '/resume.pdf' } };
      const job = [...jobs, freelance].find((j) => j.id === name || folder(j) === name);
      const id = Object.hasOwn(places, name) ? places[name] : job?.id;
      if (!id) return bad(`open: ${name}: 페이지에 없는 이름입니다. ${Object.keys(places).slice(0, 12).join(', ')} 중에서 골라 보세요.`);
      return { out: [plain(`${name}(으)로 이동합니다.`)], err: [], effect: { do: 'open', id } };
    },

    encrypt: async ({ args, stdin }) => {
      const text = args.join(' ') || (stdin ?? []).join('\n');
      if (!text) return bad('encrypt: 암호화할 문장을 적어 주세요. 예: encrypt 저녁 7시에 만나');
      if (!globalThis.crypto?.subtle) return bad('encrypt: 이 브라우저에서는 암호화 기능을 쓸 수 없습니다.');
      const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)));
      return ok([[{ t: btoa(String.fromCharCode(...iv, ...sealed)), c: 'head' }], ...(stdin ? [] : [plain('이 브라우저 안에서 AES-256-GCM으로 암호화했고, 어디에도 보내지 않았습니다.')])]);
    },

    calls: () => ({ out: [], err: [], effect: { do: 'calls' } }),
    history: () => ok(this.history.map((h, i) => [{ t: `${String(i + 1).padStart(4)}  `, c: 'dim' as const }, { t: h, run: h }])),
    clear: () => ({ out: [], err: [], effect: { do: 'clear' } }),
    whoami: () => ok([plain('guest')]),
    date: () => ok([plain(new Date().toLocaleString('ko-KR', { dateStyle: 'full', timeStyle: 'short' }))]),
    uname: () => ok([plain(`DANIEL/OS ${this.version} (리눅스 명령을 쓰는 도스)`)]),
    bash: ({ args }) => args[0] ? this.start(args[0]) : ok([]),

    dir: (input) => aside(input, '이 도스는 리눅스 명령을 씁니다. ls로 실행합니다.', this.commands.ls(input) as Output),
    type: (input) => aside(input, '이 도스는 리눅스 명령을 씁니다. cat으로 실행합니다.', this.commands.cat(input) as Output),
    sudo: () => bad('guest는 sudo를 쓸 수 없습니다. 이 일은 아무에게도 알리지 않겠습니다.'),
    rm: () => bad('rm: 읽기 전용 파일 시스템입니다. 경력은 지워지지 않습니다.'),
    vim: () => bad('vim: 나가는 방법을 찾지 못하는 분이 많아 설치하지 않았습니다. cat을 써 보세요.'),
    exit: () => ok([plain('아직 볼 것이 남아 있습니다. ↑를 누르면 지난 명령이 나옵니다.')]),
  };

  private readonly same: Record<string, string> = { ll: 'ls', less: 'cat', more: 'cat', bat: 'cat', man: 'help', cls: 'clear', ver: 'uname', sh: 'bash', fastfetch: 'neofetch', vi: 'vim', nano: 'vim', emacs: 'vim', mv: 'rm', cp: 'rm', touch: 'rm', mkdir: 'rm', rmdir: 'rm', del: 'rm', logout: 'exit', egrep: 'grep' };

  private cut(name: 'head' | 'tail', { args, stdin }: Input): Output {
    const short = args.find((a) => /^-\d+$/.test(a));
    const { rest, values } = options(args.filter((a) => a !== short), ['n']);
    const n = Number(short?.slice(1) ?? values.n ?? 10) || 10;
    const { lines, err } = this.read(name, rest, stdin);
    const part = name === 'head' ? lines.slice(0, n) : lines.slice(-n);
    return { out: markdown(part.join('\n')).slice(0, part.length), err };
  }

  /** What Tab would add, and the choices when there is more than one. */
  complete(line: string): { line: string; choices: string[] } {
    const word = line.match(/[^\s|;&]*$/)![0];
    const lead = line.slice(0, line.length - word.length);
    const first = /(^|[|;&])\s*$/.test(lead);
    let names: string[];
    let keep = '';
    if (first && !word.includes('/')) names = Object.keys(this.commands).filter((c) => !(c in this.same)).map((c) => c + ' ');
    else {
      keep = word.includes('/') ? word.slice(0, word.lastIndexOf('/') + 1) : '';
      const node = this.find(keep || '.');
      names = node?.kind === 'dir' ? node.items.map((i) => i.name + (i.kind === 'dir' ? '/' : ' ')) : [];
    }
    const start = word.slice(keep.length);
    const choices = names.filter((n) => n.startsWith(start));
    if (!choices.length) return { line, choices };
    let shared = choices[0];
    while (!choices.every((c) => c.startsWith(shared))) shared = shared.slice(0, -1);
    return { line: lead + keep + shared, choices };
  }
}

const ok = (out: Line[]): Output => ({ out, err: [] });
const bad = (text: string): Output => ({ out: [], err: [[{ t: text, c: 'err' }]] });
const aside = ({ last }: Input, text: string, result: Output): Output => last ? { ...result, out: [[{ t: text, c: 'dim' }], ...result.out] } : result;
const glob = (p: string) => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replaceAll('?', '.') + '$');

/** Splits flags from the rest. `valued` flags take the next word, or what is joined to them. */
function options(args: string[], valued: string[] = []) {
  const flags = new Set<string>();
  const values: Record<string, string> = {};
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!/^-[A-Za-z]/.test(a)) { rest.push(a); continue; }
    if (valued.includes(a[1])) values[a[1]] = a.slice(2) || args[++i];
    else for (const f of a.slice(1)) flags.add(f);
  }
  return { flags, values, rest };
}

/** A stable seven-letter name for a commit. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0').slice(0, 7);
}

function distance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return 9;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]++;
    for (let j = 1; j <= b.length; j++) {
      const old = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = old;
    }
  }
  return row[b.length];
}
