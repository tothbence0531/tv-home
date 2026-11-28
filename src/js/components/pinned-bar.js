// Shared pinned bar: the home shelf and the overview dock render the same ordered favourites.
export function appendPinnedApps(
  container,
  apps,
  { createItem, createPlaceholder, capacity = apps.length },
) {
  for (const [index, app] of apps.entries()) {
    container.append(createItem(app, index));
  }
  if (!createPlaceholder) return;
  for (let index = apps.length; index < capacity; index += 1) {
    container.append(createPlaceholder(index));
  }
}
