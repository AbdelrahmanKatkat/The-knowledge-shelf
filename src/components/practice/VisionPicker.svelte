<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  /** Choose what you need from images and how much labelled data you have; get a starting recipe. Saved with your own project note. */
  let {
    id,
    title = 'Pick a vision recipe',
    hint = 'Say what you need from the image and how much labelled data you have. You get model families, loss, metric, labelling effort and the top pitfall.',
  }: { id: string; title?: string; hint?: string } = $props();

  const TASKS = [
    { id: 'classify', label: 'Name what is in a picture', models: 'A pretrained CNN (ResNet, VGG) used as a feature extractor, then a small classifier head', loss: 'cross-entropy', metric: 'accuracy (plus a confusion matrix)', effort: 'One label per image: cheapest', warn: 'Training and test images from different cameras or settings; the model learns the background, not the object.' },
    { id: 'detect', label: 'Find and box several objects', models: 'Faster R-CNN (accurate, two-stage), or YOLO / SSD (single-pass, fast)', loss: 'box regression + class cross-entropy (+ objectness)', metric: 'mAP at an IoU threshold, e.g. 0.5', effort: 'A tight box and a class for every object: costly', warn: 'Small or crowded objects get missed or merged; check anchor sizes and image resolution.' },
    { id: 'semantic', label: 'Label every pixel by class', models: 'U-Net (encoder-decoder with skip connections), or a pretrained encoder with a decoder', loss: 'pixel-wise cross-entropy, often mixed with Dice loss', metric: 'IoU (Jaccard) or Dice per class', effort: 'A full mask per image: the most expensive labelling', warn: 'Rare classes cover few pixels, so plain accuracy looks great while they are ignored; weight them or use Dice.' },
    { id: 'instance', label: 'Separate each object instance', models: 'Mask R-CNN (detector plus a mask head per object)', loss: 'class + box + per-instance mask loss', metric: 'mask mAP at IoU thresholds', effort: 'A mask per object instance: very costly', warn: 'Touching objects of one class blur together if masks are low resolution.' },
    { id: 'keypoints', label: 'Find keypoints such as joints', models: 'A CNN that outputs one heatmap per keypoint (or regresses coordinates), often on a pretrained backbone', loss: 'mean squared error on heatmaps or coordinates', metric: 'distance error, or the share of points within a tolerance', effort: 'Click every point on every image: costly and fiddly', warn: 'Occluded or left/right-swapped points; decide up front how to label hidden joints.' },
    { id: 'generate', label: 'Make or edit images', models: 'A GAN, a VAE, or CycleGAN for style translation without paired examples', loss: 'adversarial loss (+ reconstruction or cycle-consistency terms)', metric: 'FID-style distribution distance plus your own eyes; no single number is enough', effort: 'Images only; paired labels only for paired translation', warn: 'Training is unstable and can collapse to a few repeated outputs (mode collapse); compare samples often.' },
    { id: 'fewshot', label: 'Learn from very few examples', models: 'Siamese or prototypical networks that compare embeddings; or fine-tune a pretrained model', loss: 'contrastive / triplet loss, or distance-to-prototype cross-entropy', metric: 'accuracy on held-out episodes of N classes with K examples', effort: 'A handful of labelled images per new class', warn: 'Embeddings trained on unlike data may not separate your classes; test on your own images.' },
    { id: 'caption', label: 'Describe or read text in images', models: 'A CNN encoder feeding an LSTM decoder, or a vision transformer with a text decoder', loss: 'cross-entropy over the next word or character', metric: 'BLEU or similar for captions; character/word error rate for reading text', effort: 'A sentence or transcription per image: moderate', warn: 'The decoder can repeat common phrases and ignore the image; read sample outputs, not just the score.' },
  ];
  const DATA = [
    { id: 'little', label: 'Very little (tens to a few hundred)', tip: 'Start from a pretrained backbone and freeze it. Add strong augmentation (flips, crops, colour jitter). Expect to train only the head.' },
    { id: 'some', label: 'A few thousand', tip: 'Fine-tune a pretrained model: head first, then unfreeze the top blocks at a low learning rate. Augment and hold out a clean validation set.' },
    { id: 'plenty', label: 'Plenty (tens of thousands or more)', tip: 'Fine-tuning still usually beats training from scratch. Larger models and longer training become worthwhile; the bottleneck turns into label quality.' },
  ];
  const st = new Persisted<{ task: string; data: string; note: string }>(`practice:${id}`, { task: 'classify', data: 'some', note: '' });
  const t = $derived(TASKS.find((x) => x.id === st.value.task) ?? TASKS[0]);
  const d = $derived(DATA.find((x) => x.id === st.value.data) ?? DATA[1]);
  const md = $derived(`# My vision recipe\n\nProject: ${st.value.note || '(describe it)'}\n\n- Need: ${t.label}\n- Labelled data: ${d.label}\n- Start with: ${t.models}\n- Loss: ${t.loss}\n- Metric: ${t.metric}\n- Labelling effort: ${t.effort}\n- With this much data: ${d.tip}\n- Top pitfall: ${t.warn}\n`);
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={() => downloadText('vision-recipe.md', md)}>{@html icon('download', 14)} Save file</button>
  {/snippet}
  <div class="vp-qs">
    <fieldset><legend>1 · What do you need?</legend>
      {#each TASKS as k}<label class:on={st.value.task === k.id}><input type="radio" name="{id}-t" value={k.id} bind:group={st.value.task} />{k.label}</label>{/each}
    </fieldset>
    <fieldset><legend>2 · How much labelled data?</legend>
      {#each DATA as k}<label class:on={st.value.data === k.id}><input type="radio" name="{id}-d" value={k.id} bind:group={st.value.data} />{k.label}</label>{/each}
    </fieldset>
  </div>
  <div class="vp-card" aria-live="polite">
    <dl>
      <dt>Start with</dt><dd>{t.models}</dd>
      <dt>Loss</dt><dd>{t.loss}</dd>
      <dt>Metric</dt><dd>{t.metric}</dd>
      <dt>Labelling</dt><dd>{t.effort}</dd>
      <dt>Your data</dt><dd>{d.tip}</dd>
    </dl>
    <p class="vp-warn">⚠ {t.warn}</p>
  </div>
  <label class="vp-note"><span>My project, in one line</span><textarea rows="2" bind:value={st.value.note} placeholder="e.g. Count ripe tomatoes in greenhouse photos"></textarea></label>
</Shell>

<style>
  .vp-qs { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  fieldset { border: 0; padding: 0; margin: 0; display: grid; gap: 6px; align-content: start; }
  legend { font-weight: 600; margin-bottom: 6px; color: var(--brass-2); padding: 0; }
  fieldset label { display: flex; gap: 8px; align-items: center; padding: 7px 12px; border: 1px solid var(--line); border-radius: 10px; cursor: pointer; }
  fieldset label.on { border-color: var(--green); background: rgba(134, 211, 148, 0.08); }
  input[type='radio'] { accent-color: var(--green); }
  .vp-card { margin-top: 14px; padding: 14px 16px; border: 1px solid var(--line-strong); border-radius: 12px; background: rgba(0, 0, 0, 0.2); }
  dl { display: grid; grid-template-columns: 110px 1fr; gap: 6px 14px; margin: 0; }
  dt { color: var(--muted); font-weight: 600; } dd { margin: 0; }
  .vp-warn { margin: 10px 0 0; color: var(--warm); font-size: 0.92rem; }
  .vp-note { display: grid; gap: 6px; margin-top: 12px; font-size: 0.92rem; }
  @media (max-width: 760px) { .vp-qs { grid-template-columns: 1fr; } dl { grid-template-columns: 1fr; } }
</style>
