// Generation guard for async source starts (getUserMedia can resolve long after the user pressed Stop or chose a demo).
export function createGuard() {
  let gen = 0, pending = false;
  return {
    begin() { if (pending) return null; pending = true; return ++gen; },   // null = a start is already pending
    isCurrent(token) { return token === gen; },
    finish(token) { if (token === gen) pending = false; },
    supersede() { gen++; pending = false; return gen; },                   // a newer source choice (e.g. demo click) starts: older async starts become stale
    cancel() { gen++; pending = false; },                                   // Stop / demo / clear invalidate pending starts
    get pending() { return pending; },
  };
}
