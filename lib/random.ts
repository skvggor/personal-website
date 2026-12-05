export function createRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = Math.trunc(state);
    state = Math.trunc(state + 0x6d2b79f5);

    let temporary = Math.imul(state ^ (state >>> 15), 1 | state);

    temporary =
      (temporary + Math.imul(temporary ^ (temporary >>> 7), 61 | temporary)) ^
      temporary;

    return ((temporary ^ (temporary >>> 14)) >>> 0) / 4294967296;
  };
}
