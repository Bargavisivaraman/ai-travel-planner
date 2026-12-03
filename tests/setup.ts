// Shared test setup. jest-dom matchers only apply where a DOM exists, but
// importing them is harmless under the node environment.
import "@testing-library/jest-dom/vitest";

// Node 22+ defines globalThis.localStorage whose getter returns undefined
// unless node runs with --localstorage-file; under the jsdom environment it
// shadows the working implementation. Install a Map-backed Storage so
// component tests get a deterministic store (same fix as Nexume's suite).
class MemoryStorage {
  #map = new Map<string, string>();
  get length() { return this.#map.size; }
  key(i: number) { return [...this.#map.keys()][i] ?? null; }
  getItem(k: string) { return this.#map.has(String(k)) ? this.#map.get(String(k))! : null; }
  setItem(k: string, v: string) { this.#map.set(String(k), String(v)); }
  removeItem(k: string) { this.#map.delete(String(k)); }
  clear() { this.#map.clear(); }
}

if (typeof window !== "undefined") {
  for (const key of ["localStorage", "sessionStorage"] as const) {
    if (!globalThis[key] || typeof globalThis[key]?.getItem !== "function") {
      const store = new MemoryStorage() as unknown as Storage;
      Object.defineProperty(globalThis, key, { value: store, configurable: true, writable: true });
      Object.defineProperty(window, key, { value: store, configurable: true, writable: true });
    }
  }
}

// Without vitest globals, Testing Library's auto-cleanup never registers —
// renders then leak across tests in a file. Register it explicitly, and stub
// ResizeObserver for recharts' ResponsiveContainer.
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => cleanup());

if (typeof window !== "undefined" && !("ResizeObserver" in window)) {
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (window as unknown as { ResizeObserver: unknown }).ResizeObserver = RO;
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = RO;
}
