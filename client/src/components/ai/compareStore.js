import { useSyncExternalStore } from "react";

// Compare selection: up to 3 { id, title } entries in sessionStorage under one key.
export const COMPARE_STORAGE_KEY = "aussie_rentals_compare";
export const MAX_COMPARE = 3;
const CHANGE_EVENT = "aussie-rentals-compare-change";
const EMPTY = [];

let cachedRaw = null;
let cachedList = EMPTY;

function readRaw() {
  try {
    return sessionStorage.getItem(COMPARE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function parse(raw) {
  if (!raw) return EMPTY;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    const seen = new Set();
    const list = [];
    for (const item of parsed) {
      const id = Number(item?.id);
      if (!Number.isInteger(id) || id < 0 || seen.has(id)) continue;
      seen.add(id);
      list.push({ id, title: typeof item.title === "string" ? item.title : `Rental #${id}` });
      if (list.length >= MAX_COMPARE) break;
    }
    return list;
  } catch {
    return EMPTY;
  }
}

export function getCompareList() {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = parse(raw);
  }
  return cachedList;
}

function write(list) {
  try {
    sessionStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage unavailable (private mode etc.): selection just won't persist.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function addToCompare(rental) {
  const list = getCompareList();
  const id = Number(rental?.id);
  if (!Number.isInteger(id) || list.some((r) => r.id === id) || list.length >= MAX_COMPARE) {
    return false;
  }
  write([...list, { id, title: rental.title || `Rental #${id}` }]);
  return true;
}

export function removeFromCompare(id) {
  write(getCompareList().filter((r) => r.id !== Number(id)));
}

export function clearCompare() {
  write([]);
}

function subscribe(callback) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useCompareList() {
  return useSyncExternalStore(subscribe, getCompareList, () => EMPTY);
}
