// Every page counts visits, but only on the live site.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const scriptsAddedOn = (hostname) => {
  const added = [];
  const createElement = () => ({ setAttribute(name, value) { this[name] = value; } });
  vm.runInNewContext(read("public/visits.js"), { window: { location: { hostname } }, document: { createElement, body: { append: (item) => added.push(item) } } });
  return added;
};

test("runs on the live site only", () => {
  for (const host of ["thenexusleague.ca", "www.thenexusleague.ca"]) {
    const [script, ...others] = scriptsAddedOn(host);
    assert.equal(others.length, 0);
    assert.match(script.src, /^https:\/\/static\.cloudflareinsights\.com\//);
    assert.match(JSON.parse(script["data-cf-beacon"]).token, /^[0-9a-f]{32}$/);
  }
  for (const host of ["localhost", "127.0.0.1", "thenexusleague.ca.example.com"]) assert.equal(scriptsAddedOn(host).length, 0);
});
test("is on the main site and every legacy page", () => {
  for (const page of ["public/index.html", "legacy/public/index.html", "public/legacy/index.html", "public/legacy/stats/index.html", "public/legacy/about/index.html"]) {
    assert.equal(read(page).split('<script src="/visits.js" defer></script>').length, 2, page);
  }
});
