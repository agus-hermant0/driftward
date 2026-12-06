// The mission log: every discovery and event, stamped with mission time.
// The log is what the judge sees of "what was found", so entries are short,
// specific and in plain language.

export function createLog() {
  const entries = [];
  return {
    entries,
    /** Add an entry. `time` is seconds on the mission clock. */
    add(time, text) {
      const mm = String(Math.floor(time / 60)).padStart(2, '0');
      const ss = String(Math.floor(time % 60)).padStart(2, '0');
      entries.push({ at: `T+${mm}:${ss}`, text });
      if (entries.length > 40) entries.shift();
    },
    /** The last few entries, for the side panel. */
    recent(count) {
      return entries.slice(-count);
    },
  };
}
