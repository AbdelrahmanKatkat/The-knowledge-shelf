import { load, save } from './store';

/**
 * Reactive value saved to localStorage. Starts at `initial` (so server HTML and first client render match),
 * then loads the saved value after mount and saves every change.
 */
export class Persisted<T> {
  value = $state() as T;
  loaded = $state(false);
  constructor(key: string, initial: T) {
    this.value = initial;
    $effect(() => {
      const v = load<T>(key);
      if (v !== undefined) this.value = v;
      this.loaded = true;
    });
    $effect(() => {
      const snap = $state.snapshot(this.value);
      if (this.loaded) save(key, snap);
    });
  }
}
