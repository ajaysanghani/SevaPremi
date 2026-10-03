// Shared by ProfileSectionRail and AddMoreSectionsSheet: both need to scroll
// to a section that may not be mounted yet at click time (progressively
// revealed via PurposeSectionGate, or still streaming in behind a Suspense
// boundary). A single fixed `setTimeout` guesses wrong under load — this
// polls for the element instead, bounded so a permanently-missing id doesn't
// poll forever.
export function scrollToIdWhenReady(id: string, timeoutMs = 5000, intervalMs = 100): void {
  const deadline = Date.now() + timeoutMs;
  function attempt() {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (Date.now() >= deadline) return;
    setTimeout(attempt, intervalMs);
  }
  attempt();
}
