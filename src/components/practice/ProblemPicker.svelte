<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  /** Choose what you are predicting and what your data looks like; get a starting recipe for the network. Saved with your own project note. */
  let {
    id,
    title = 'Pick a starting recipe',
    hint = 'Answer two questions about your problem. You get the output layer, the loss and a sensible body to start from.',
  }: { id: string; title?: string; hint?: string } = $props();

  const TASKS = [
    { id: 'binary', label: 'Yes / no', head: '1 unit, sigmoid activation', loss: 'binary cross-entropy', metric: 'accuracy', target: 'a 0/1 label per example', warn: 'Check the classes are balanced; if 95% of examples are "no", 95% accuracy means nothing.' },
    { id: 'multi', label: 'One of many classes', head: 'one unit per class, softmax activation', loss: 'categorical cross-entropy (one-hot labels) or sparse version (integer labels)', metric: 'accuracy', target: 'one class index per example', warn: 'Do not make the last hidden layer narrower than the number of classes; it becomes a bottleneck.' },
    { id: 'tags', label: 'Several tags at once', head: 'one unit per tag, sigmoid activation', loss: 'binary cross-entropy', metric: 'per-tag precision / recall', target: 'a vector of 0/1 flags', warn: 'Each tag is its own yes/no; never use softmax here, it forces tags to compete.' },
    { id: 'number', label: 'A number', head: '1 unit, no activation', loss: 'mean squared error', metric: 'mean absolute error', target: 'a real-valued target', warn: 'Normalise the inputs (and the target if its scale is huge); mismatched scales stall training.' },
  ];
  const DATA = [
    { id: 'table', label: 'Table of numbers', body: 'A few Dense layers (16–64 units, ReLU). Standardise every column first.' },
    { id: 'image', label: 'Images', body: 'Stacked Conv2D + MaxPooling blocks, then Flatten (or global pooling) and a Dense head. Add data augmentation if you have little data; try a pretrained base first.' },
    { id: 'seq', label: 'Text or sequences', body: 'An Embedding layer, then a GRU/LSTM (or 1D convnet if order matters locally rather than globally), then the Dense head.' },
  ];
  const st = new Persisted<{ task: string; data: string; note: string }>(`practice:${id}`, { task: 'binary', data: 'table', note: '' });
  const t = $derived(TASKS.find((x) => x.id === st.value.task) ?? TASKS[0]);
  const d = $derived(DATA.find((x) => x.id === st.value.data) ?? DATA[0]);
  const md = $derived(`# My model recipe\n\nProblem: ${st.value.note || '(describe it)'}\n\n- Predicting: ${t.label} (${t.target})\n- Data: ${d.label}\n- Body: ${d.body}\n- Output layer: ${t.head}\n- Loss: ${t.loss}\n- Metric: ${t.metric}\n- Watch out: ${t.warn}\n`);
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={() => downloadText('model-recipe.md', md)}>{@html icon('download', 14)} Save file</button>
  {/snippet}
  <div class="qs">
    <fieldset><legend>1 · What are you predicting?</legend>
      {#each TASKS as k}<label class:on={st.value.task === k.id}><input type="radio" name="{id}-t" value={k.id} bind:group={st.value.task} />{k.label}</label>{/each}
    </fieldset>
    <fieldset><legend>2 · What does the data look like?</legend>
      {#each DATA as k}<label class:on={st.value.data === k.id}><input type="radio" name="{id}-d" value={k.id} bind:group={st.value.data} />{k.label}</label>{/each}
    </fieldset>
  </div>
  <div class="card">
    <dl>
      <dt>Body</dt><dd>{d.body}</dd>
      <dt>Output layer</dt><dd>{t.head}</dd>
      <dt>Loss</dt><dd>{t.loss}</dd>
      <dt>Metric</dt><dd>{t.metric}</dd>
      <dt>Targets</dt><dd>{t.target}</dd>
    </dl>
    <p class="warn">⚠ {t.warn}</p>
  </div>
  <label class="note"><span>My problem, in one line</span><textarea rows="2" bind:value={st.value.note} placeholder="e.g. Tag support emails by topic"></textarea></label>
</Shell>

<style>
  .qs { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  fieldset { border: 0; padding: 0; margin: 0; display: grid; gap: 6px; align-content: start; }
  legend { font-weight: 600; margin-bottom: 6px; color: var(--brass-2); padding: 0; }
  label.on { border-color: var(--green); background: rgba(134, 211, 148, 0.08); }
  fieldset label { display: flex; gap: 8px; align-items: center; padding: 7px 12px; border: 1px solid var(--line); border-radius: 10px; cursor: pointer; }
  input[type='radio'] { accent-color: var(--green); }
  .card { margin-top: 14px; padding: 14px 16px; border: 1px solid var(--line-strong); border-radius: 12px; background: rgba(0, 0, 0, 0.2); }
  dl { display: grid; grid-template-columns: 110px 1fr; gap: 6px 14px; margin: 0; }
  dt { color: var(--muted); font-weight: 600; } dd { margin: 0; }
  .warn { margin: 10px 0 0; color: var(--warm); font-size: 0.92rem; }
  .note { display: grid; gap: 6px; margin-top: 12px; font-size: 0.92rem; }
  @media (max-width: 760px) { .qs { grid-template-columns: 1fr; } dl { grid-template-columns: 1fr; } }
</style>
