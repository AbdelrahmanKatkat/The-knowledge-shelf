<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  /**
   * A weekly tracking card (e.g. a DBT diary card): rows × 7 days.
   * "rating" rows cycle 0..scale on tap; "check" rows toggle. Saved per week in this browser.
   */
  interface Row { label: string; kind?: 'rating' | 'check'; group?: string }
  let {
    id,
    title = 'My diary card',
    hint = 'Tap a cell to rate it (tap again to go up, it wraps back to empty). One card per week.',
    rows,
    scale = 5,
    note = 'Anything worth remembering this week?',
  }: { id: string; title?: string; hint?: string; rows: Row[]; scale?: number; note?: string } = $props();

  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  type Week = { cells: Record<string, number>; note: string };
  const st = new Persisted<Record<string, Week>>(`practice:${id}`, {});

  function monday(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
  let offset = $state(0);
  const start = $derived.by(() => { const m = monday(new Date()); m.setDate(m.getDate() + offset * 7); return m; });
  const key = $derived(start.toISOString().slice(0, 10));
  const week = $derived(st.value[key] ?? { cells: {}, note: '' });
  const todayIdx = $derived(offset === 0 ? (new Date().getDay() + 6) % 7 : -1);
  const label = $derived(start.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }));

  function setWeek(w: Week) { st.value = { ...st.value, [key]: w }; }
  function tap(r: number, d: number) {
    const k = `${r}:${d}`, row = rows[r];
    const cur = week.cells[k] ?? 0;
    const next = row.kind === 'check' ? (cur ? 0 : 1) : (cur + 1) % (scale + 1);
    setWeek({ ...week, cells: { ...week.cells, [k]: next } });
  }
  const val = (r: number, d: number) => week.cells[`${r}:${d}`] ?? 0;
  const groups = $derived([...new Set(rows.map((r) => r.group ?? ''))]);
  function heat(v: number, kind?: string) {
    if (!v) return 'transparent';
    if (kind === 'check') return 'rgba(143, 214, 148, 0.55)';
    return `rgba(233, 196, 106, ${0.18 + (v / scale) * 0.62})`;
  }
  function exportMd() {
    const lines = [`# ${title}: week of ${label}`, '', `| | ${DAYS.join(' | ')} |`, `|---|${DAYS.map(() => '---').join('|')}|`];
    rows.forEach((row, r) => lines.push(`| ${row.label} | ${DAYS.map((_, d) => (row.kind === 'check' ? (val(r, d) ? '✓' : '') : val(r, d) || '')).join(' | ')} |`));
    if (week.note) lines.push('', week.note);
    downloadText(`${id}-${key}.md`, lines.join('\n'));
  }
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={exportMd}>{@html icon('download', 14)} Save week</button>
    <button class="btn small" onclick={() => print()}>{@html icon('printer', 14)}</button>
  {/snippet}
  <div class="nav">
    <button class="icon-btn" onclick={() => offset--} aria-label="Previous week">{@html icon('left', 16)}</button>
    <b>Week of {label}{offset === 0 ? ' (this week)' : ''}</b>
    <button class="icon-btn" onclick={() => offset++} disabled={offset >= 0} aria-label="Next week">{@html icon('chevron', 16)}</button>
  </div>
  <div class="scroll">
    <table>
      <thead><tr><th></th>{#each DAYS as d, i}<th class:today={i === todayIdx}>{d}</th>{/each}</tr></thead>
      <tbody>
        {#each groups as g}
          {#if g}<tr class="grp"><td colspan="8">{g}</td></tr>{/if}
          {#each rows as row, r}
            {#if (row.group ?? '') === g}
              <tr>
                <th scope="row">{row.label}</th>
                {#each DAYS as day, d}
                  {@const v = val(r, d)}
                  <td class:today={d === todayIdx}>
                    <button style="background:{heat(v, row.kind)}" onclick={() => tap(r, d)} aria-label="{row.label}, {day}: {row.kind === 'check' ? (v ? 'yes' : 'no') : v}">
                      {row.kind === 'check' ? (v ? '✓' : '') : v || ''}
                    </button>
                  </td>
                {/each}
              </tr>
            {/if}
          {/each}
        {/each}
      </tbody>
    </table>
  </div>
  <label class="note"><span>{note}</span><textarea rows="2" value={week.note} oninput={(e) => setWeek({ ...week, note: (e.target as HTMLTextAreaElement).value })}></textarea></label>
</Shell>

<style>
  .nav { display: flex; align-items: center; justify-content: center; gap: 14px; margin-bottom: 10px; }
  .nav button[disabled] { opacity: 0.35; }
  .scroll { overflow-x: auto; }
  table { width: 100%; border-collapse: separate; border-spacing: 4px; min-width: 520px; }
  th { font-weight: 600; font-size: 0.85rem; color: var(--muted); }
  thead th.today { color: var(--gold); }
  tbody th { text-align: left; color: var(--text); font-size: 0.95rem; padding-right: 8px; min-width: 140px; }
  td { padding: 0; }
  td button { width: 100%; min-width: 38px; height: 36px; border-radius: 6px; border: 1px solid var(--line); cursor: pointer; font-weight: 700; color: var(--ink); transition: background 0.2s; }
  td.today button { border-color: var(--gold); }
  td button:hover { border-color: var(--brass-2); }
  .grp td { padding: 10px 0 2px; font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--brass); font-weight: 700; }
  .note { display: grid; gap: 6px; margin-top: 12px; font-size: 0.95rem; }
</style>
