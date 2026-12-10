import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import STYLES from 'virtual:p5art-styles';
import { Check, ChevronDown, Copy, Download, Loader2, Shuffle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Toaster } from '@/components/ui/sonner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { Job } from './worker';

interface Result {
  id: number;
  key: string;
  style: string;
  seed: string;
  svg: string;
  ms: number;
  error?: string;
}

const DEFAULT_SIZE = 1000;
const newSeed = () => Math.random().toString(36).slice(2, 10);

// the piece a visitor sees first, when the link names none
const FIRST = { style: 'perlin-tangles', seed: 'hbffeebv' };

/** Initial state from the URL hash (#style/seed), so a piece can be linked. */
function fromHash() {
  const [style, seed] = location.hash.slice(1).split('/');
  if (!style) return { ...FIRST };
  return {
    style: STYLES.some((s) => s.name === style) ? style : STYLES[0].name,
    seed: seed ? decodeURIComponent(seed) : newSeed(),
  };
}

// a JS string literal in single quotes, safe for any seed
const quote = (s: string) => `'${JSON.stringify(s).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`;

// header, panel + art, and footer share one width. On wide screens it is just
// what the art needs: the art's side is the viewport height minus header (80),
// footer (69), bottom padding (24) and caption (28); add panel (340), gap (24)
// and side padding (48): 100svh - 201px + 412px = 100svh + 211px (+1 to spare)
const SHELL = 'mx-auto w-full max-w-7xl lg:max-w-[min(110rem,calc(100svh+212px))]';

function snippet(r: Result, opts: { square: boolean; size: number; mono: boolean }) {
  const extra = [
    opts.size !== DEFAULT_SIZE && `size: ${opts.size}`,
    !opts.square && `fit: 'none'`,
    opts.mono && 'mono: true',
  ].filter(Boolean);
  const lines = [`style: ${quote(r.style)}`, `seed: ${quote(String(r.seed))}`, ...extra].map((l) => `  ${l},`).join('\n');
  return `import { createArt } from 'p5art';\n\nconst svg = createArt({\n${lines}\n});`;
}

export default function App() {
  const [initial] = useState(fromHash);
  const [style, setStyle] = useState(initial.style);
  const [seed, setSeed] = useState(initial.seed);
  const [seedDraft, setSeedDraft] = useState(initial.seed);
  const [square, setSquare] = useState(true);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [mono, setMono] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);
  // options fold away on phones and tablets; beside the art (lg) they are always open, with no toggle
  const [showOptions, setShowOptions] = useState(false);
  const [wide, setWide] = useState(() => matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const mq = matchMedia('(min-width: 1024px)');
    const onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // one worker for the page; only the latest job's answer is shown
  const worker = useRef<Worker | null>(null);
  const latest = useRef(0);
  useEffect(() => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }: MessageEvent<Result>) => {
      if (data.id !== latest.current) return;
      if (data.error) toast.error(data.error);
      else setResult(data);
    };
    worker.current = w;
    return () => w.terminate();
  }, []);

  // the settings being drawn; the shown piece is stale ("busy") until its key matches
  const key = JSON.stringify([style, seed, size, square, mono]);
  useEffect(() => {
    const job: Job = { id: ++latest.current, key, style, seed, size, fit: square ? 'contain' : 'none', mono };
    worker.current?.postMessage(job);
    history.replaceState(null, '', `#${style}/${encodeURIComponent(seed)}`);
  }, [key, style, seed, size, square, mono]);
  const busy = result?.key !== key;

  // show the piece through an <img>, so page CSS never touches the artwork
  const url = useMemo(() => (result ? URL.createObjectURL(new Blob([result.svg], { type: 'image/svg+xml' })) : ''), [result]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const reroll = useCallback(() => {
    const s = newSeed();
    setSeed(s);
    setSeedDraft(s);
  }, []);
  const surprise = useCallback(() => {
    setStyle(STYLES[Math.floor(Math.random() * STYLES.length)].name);
    reroll();
  }, [reroll]);

  // Space is the Surprise me shortcut (a focused field or button keeps its own Space)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'BUTTON'].includes(tag) && !(e.target as HTMLElement).closest('[role=listbox]')) {
        e.preventDefault();
        surprise();
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [surprise]);

  const dims = result?.svg.match(/width="(\d+)" height="(\d+)"/);
  // the largest box of the piece's shape that fits the space (an <img> of an
  // SVG would otherwise stop at the SVG's own pixel size)
  const frame = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect;
      setSpace((s) => (s.w === w && s.h === h ? s : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const aspect = dims ? Number(dims[1]) / Number(dims[2]) : 1;
  // leave room for the one-line caption under the piece
  const fitW = Math.max(0, Math.min(space.w, (space.h - 28) * aspect));
  const art = { width: fitW, height: fitW / aspect };
  const current = STYLES.find((s) => s.name === style)!;

  const download = () => {
    if (!result) return;
    const a = Object.assign(document.createElement('a'), { href: url, download: `${result.style}-${result.seed}${mono ? '-mono' : ''}.svg` });
    a.click();
    toast.success(`Saved ${a.download}`);
  };
  const code = result ? snippet(result, { square, size, mono }) : '';
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy the code');
    }
  };
  const copyInstall = async () => {
    try {
      await navigator.clipboard.writeText('npm i p5art');
      toast.success('Command copied');
    } catch {
      toast.error('Could not copy the command');
    }
  };

  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <header className={`${SHELL} flex flex-wrap items-baseline gap-x-4 gap-y-1 px-6 pt-8 pb-4`}>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">P5Art</h1>
        <p className="text-sm text-muted-foreground">
          Generative p5.js sketches, recorded as SVG.
        </p>
      </header>

      <main className={`${SHELL} grid flex-1 content-start gap-6 px-6 pb-6 lg:grid-cols-[340px_1fr] lg:content-stretch`}>
        {/* two buttons always; the rest folds away (closed on phones and tablets, so the art comes first) */}
        <Collapsible open={wide || showOptions} onOpenChange={setShowOptions} asChild>
          <Card className="self-start">
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="lg" className="h-10" onClick={surprise}>
                    <Sparkles data-icon="inline-start" className="max-[359px]:hidden" /> Surprise me
                  </Button>
                  <Button size="lg" className="h-10" onClick={download} disabled={!result}>
                    <Download data-icon="inline-start" className="max-[359px]:hidden" /> Download SVG
                  </Button>
                </div>
                {/* the shortcut, only where there is a keyboard */}
                <p className="hidden items-center gap-1.5 text-xs text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:flex">
                  or press
                  <kbd className="inline-flex h-5 items-center rounded bg-muted px-1.5 font-sans text-[11px] font-medium text-foreground/70">
                    Space
                  </kbd>
                  for another surprise
                </p>
              </div>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between px-2 lg:hidden text-muted-foreground [&[data-state=open]>svg]:rotate-180">
                  <span>
                    Options <span className="text-foreground">· {current.title}</span>
                  </span>
                  <ChevronDown className="transition-transform" />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="grid gap-5 pt-1">
                <div className="grid gap-2">
                  <Label htmlFor="style">Style</Label>
                  <Select value={style} onValueChange={setStyle}>
                    <SelectTrigger id="style" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-80">
                      {STYLES.map((s) => (
                        <SelectItem key={s.name} value={s.name}>
                          {s.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="seed">Seed</Label>
                  <div className="flex gap-2">
                    <Input
                      id="seed"
                      value={seedDraft}
                      spellCheck={false}
                      onChange={(e) => setSeedDraft(e.target.value)}
                      onBlur={() => seedDraft && setSeed(seedDraft)}
                      onKeyDown={(e) => e.key === 'Enter' && seedDraft && setSeed(seedDraft)}
                    />
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="outline" size="icon" onClick={reroll} aria-label="New seed">
                          <Shuffle />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>New seed (space)</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
                <Separator />

                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="square">Square</Label>
                  <Switch className="relative after:absolute after:-inset-3 after:content-['']" id="square" checked={square} onCheckedChange={setSquare} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="size">{square ? 'Size (px)' : 'Width (px)'}</Label>
                  <Input
                    id="size"
                    type="number"
                    min={16}
                    defaultValue={DEFAULT_SIZE}
                    onBlur={(e) => setSize(Math.max(16, Number(e.target.value) || DEFAULT_SIZE))}
                    onKeyDown={(e) => e.key === 'Enter' && setSize(Math.max(16, Number(e.currentTarget.value) || DEFAULT_SIZE))}
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="mono">Black and white</Label>
                  <Switch className="relative after:absolute after:-inset-3 after:content-['']" id="mono" checked={mono} onCheckedChange={setMono} />
                </div>

                <Separator />

                <div className="relative w-full rounded-md bg-muted p-3 pr-10">
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed">{code}</pre>
                  <Button variant="ghost" size="icon" className="absolute top-1 right-1" onClick={copyCode} aria-label="Copy code">
                    {copied ? <Check /> : <Copy />}
                  </Button>
                </div>
              </CollapsibleContent>
            </CardContent>
          </Card>
        </Collapsible>

        {/* the art fills the space between header and footer (absolutely placed, so it never pushes the page taller) */}
        <section className="relative order-first h-[calc(min(100vw-3rem,70svh)+2rem)] lg:order-none lg:h-auto lg:min-h-[480px]">
          <div ref={frame} className="absolute inset-0">
            {/* the piece sits beside the panel on wide screens, with its caption right under it */}
            <div className="absolute inset-x-0 top-0 mx-auto lg:ml-0" style={{ width: art.width }}>
              {url && (
                <img
                  src={url}
                  alt={`${current.title}, seed ${result?.seed}`}
                  className="block rounded-sm bg-white shadow-lg ring-1 ring-black/5 transition-opacity"
                  style={{ ...art, opacity: busy ? 0.55 : 1 }}
                />
              )}
              {busy && <Loader2 className="absolute top-1/2 left-1/2 size-6 -translate-1/2 animate-spin text-muted-foreground" />}
              {result && (
                <p className="relative left-1/2 mt-2 w-max max-w-[calc(100vw-3rem)] -translate-x-1/2 truncate text-center text-xs text-muted-foreground tabular-nums">
                  {current.title} · {dims ? `${dims[1]}×${dims[2]} px` : ''} · {(result.svg.length / 1024).toFixed(0)} kB ·{' '}
                  {result.ms.toFixed(0)} ms<span className="max-sm:hidden"> · original canvas {current.width}×{current.height}</span>
                </p>
              )}
            </div>
          </div>
        </section>
      </main>
      {/* one line on wide screens; each phrase stays whole when it wraps */}
      <footer className={`${SHELL} flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t px-6 py-4 text-sm text-muted-foreground`}>
        <Button variant="outline" className="font-mono" onClick={copyInstall}>
          npm i p5art
          <Copy />
        </Button>
        <a className="py-2 underline underline-offset-4 hover:text-foreground" href="https://github.com/harrywang/p5art">GitHub</a>
        <a className="px-1 py-2 underline underline-offset-4 hover:text-foreground" href="https://www.npmjs.com/package/p5art">npm</a>
        <span className="whitespace-nowrap">
          Sketches:{' '}
          <a className="py-2 underline underline-offset-4 hover:text-foreground" href="https://github.com/kgolid/p5ycho">
            p5ycho
          </a>{' '}
          by{' '}
          <a className="py-2 underline underline-offset-4 hover:text-foreground" href="https://generated.space/">
            Kjetil Midtgarden Golid
          </a>{' '}
          (MIT)
        </span>
        <span className="whitespace-nowrap">
          Made by{' '}
          <a className="py-2 text-foreground underline underline-offset-4" href="https://www.harrywang.me/">
            Harry Wang
          </a>
        </span>
      </footer>
      <Toaster position="bottom-center" />
    </div>
  );
}
