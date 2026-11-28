// Pinned apps are the ordered favourites shared by the home shelf and the overview dock.
export const SHELF_CAPACITY = 6;

export function resolvePinnedApps(apps, pinnedIds, capacity = Infinity) {
  const byId = new Map((apps || []).map((app) => [String(app.id), app]));
  return (pinnedIds || [])
    .map((id) => byId.get(String(id)))
    .filter((app) => app?.url)
    .slice(0, capacity);
}
