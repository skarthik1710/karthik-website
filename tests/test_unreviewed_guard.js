// Run: node tests/test_unreviewed_guard.js   (no credentials needed)
// Checks the rule that decides whether an issue item was actually fact-checked.
const assert = require("assert");
const path = require("path");
const fs = require("fs");
// Load only isUnreviewed from functions/index.js without starting Firebase.
const src = fs.readFileSync(path.join(__dirname, "..", "functions", "index.js"), "utf8");
const m = src.match(/function isUnreviewed\(item\) \{[\s\S]*?\n\}/);
assert(m, "isUnreviewed not found in functions/index.js");
const isUnreviewed = new Function(m[0] + "; return isUnreviewed;")();
const ok = { fact_checker: { verdict: "pass" }, editor: { verdict: "revise" } };
const err = { fact_checker: { verdict: "error", error: "429 RESOURCE_EXHAUSTED" }, editor: { verdict: "pass" } };
assert.strictEqual(isUnreviewed({ review: ok }), false, "both reviewers ran");
assert.strictEqual(isUnreviewed({ review: err }), true, "one reviewer errored");
assert.strictEqual(isUnreviewed({ review: { fact_checker: { verdict: "fail" }, editor: { verdict: "fail" } } }), false, "a fail is still a review");
assert.strictEqual(isUnreviewed({}), true, "no review at all");
assert.strictEqual(isUnreviewed({ review: {} }), true, "empty review");
assert.strictEqual(isUnreviewed({ review: { fact_checker: {} } }), true, "reviewer without a verdict");
// The admin page must use the same rule.
const page = fs.readFileSync(path.join(__dirname, "..", "public", "admin", "index.html"), "utf8");
const p = page.match(/function isUnreviewed\(d\) \{[\s\S]*?\n    \}/);
assert(p, "admin page isUnreviewed not found");
const pageFn = new Function(p[0] + "; return isUnreviewed;")();
for (const item of [{ review: ok }, { review: err }, {}, { review: {} }, { review: { fact_checker: {} } }]) {
    assert.strictEqual(pageFn(item), isUnreviewed(item), "page and server disagree on " + JSON.stringify(item));
}
assert(/startsWith\("UNREVIEWED"\)/.test(page) && /SEND UNREVIEWED/.test(page), "admin page must ask for a typed confirmation");
assert(/allowUnreviewed !== true/.test(src), "server must refuse without the override");
console.log("unreviewed guard: all checks passed");
