const RESET_PATH_REGEX = /\/password\/resetpassword\/([^/?#]+)\/?$/i;
const RESET_QUERY_KEYS = ["resetId", "reset_id", "token", "id"];

export function getResetIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  for (const key of RESET_QUERY_KEYS) {
    const value = params.get(key);
    if (value && value.trim()) {
      return value.trim();
    }
  }

  const pathMatch = window.location.pathname.match(RESET_PATH_REGEX);
  if (pathMatch?.[1]) {
    return decodeURIComponent(pathMatch[1]).trim();
  }

  const hash = window.location.hash || "";
  const hashPathMatch = hash.replace(/^#/, "").match(RESET_PATH_REGEX);
  if (hashPathMatch?.[1]) {
    return decodeURIComponent(hashPathMatch[1]).trim();
  }

  if (hash.startsWith("#resetId=")) {
    const value = decodeURIComponent(hash.slice("#resetId=".length)).trim();
    if (value) return value;
  }

  return null;
}

export function clearResetIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  let updated = false;

  for (const key of RESET_QUERY_KEYS) {
    if (params.has(key)) {
      params.delete(key);
      updated = true;
    }
  }

  let nextPathname = window.location.pathname;
  if (RESET_PATH_REGEX.test(nextPathname)) {
    nextPathname = "/";
    updated = true;
  }

  let nextHash = window.location.hash;
  if (
    RESET_PATH_REGEX.test(nextHash.replace(/^#/, "")) ||
    nextHash.startsWith("#resetId=")
  ) {
    nextHash = "";
    updated = true;
  }

  if (updated) {
    const query = params.toString();
    const nextUrl = `${nextPathname}${query ? `?${query}` : ""}${nextHash}`;
    window.history.replaceState({}, document.title, nextUrl);
  }
}
