/**
 * The address being checked travels after `#`, which browsers send to nobody: not to our server,
 * not in the referrer and not to Google Analytics. Links written with `?url=` still work.
 */
export const shareHash = (address: string) => `#url=${encodeURIComponent(address)}`;

export const sharedAddress = ({ search, hash }: { search: string; hash: string }) =>
  new URLSearchParams(hash.slice(1)).get("url") || new URLSearchParams(search).get("url");

/** Moves `?url=` behind the `#`. It has to run before anything reads `location`. */
export function hideAddress() {
  const address = new URLSearchParams(location.search).get("url");
  if (address) history.replaceState(null, "", location.pathname + shareHash(address));
}
