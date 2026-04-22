import dom from "@left4code/tw-starter/dist/js/dom";

if (typeof window !== "undefined") {
  window.$ = dom;
  window.jQuery = dom;
}

if (typeof globalThis !== "undefined") {
  globalThis.$ = dom;
  globalThis.jQuery = dom;
}
