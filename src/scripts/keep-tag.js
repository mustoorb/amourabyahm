// Switching between Grid and Explore keeps the filter that's on.
export function keepTag(tag) {
  document.querySelectorAll('a[data-view-link]').forEach((a) => (a.search = tag ? `?tag=${encodeURIComponent(tag)}` : ''));
}
