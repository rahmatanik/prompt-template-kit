import { test } from "node:test";
import assert from "node:assert/strict";
import { compile, estimateTokens, fewShot, MissingVariablesError, trimToBudget } from "../src/index.ts";

test("lists variables and renders values, defaults and objects", () => {
  const t = compile("Hi {{ name }}, tone: {{tone|friendly}}. Data: {{data}}");
  assert.deepEqual(t.variables.map((v) => [v.name, v.required]), [["name", true], ["tone", false], ["data", true]]);
  assert.equal(t.render({ name: "Rahmat", data: { a: 1 } }), 'Hi Rahmat, tone: friendly. Data: {\n  "a": 1\n}');
});

test("reports every missing variable at once", () => {
  const t = compile("{{a}} {{b}} {{c|x}}");
  assert.deepEqual(t.missing({ a: "1" }), ["b"]);
  assert.throws(() => t.render({}), (e: unknown) => e instanceof MissingVariablesError && e.missing.join() === "a,b");
  assert.equal(t.render({}, { allowMissing: true }), "  x");
});

test("supports escaped literals and repeated variables", () => {
  const t = compile("\\{{literal}} {{x}} {{x}}");
  assert.equal(t.render({ x: "go" }), "{{literal}} go go");
});

test("estimates tokens and trims to a budget on paragraph/sentence boundaries", () => {
  assert.equal(estimateTokens("abcdefgh"), 2);
  const text = "First paragraph here.\n\nSecond paragraph is a bit longer and has two sentences. It keeps going for a while.\n\nThird.";
  const out = trimToBudget(text, 20);
  assert.ok(estimateTokens(out) <= 21);
  assert.ok(out.startsWith("First paragraph here."));
  assert.ok(out.endsWith("…"));
  assert.equal(trimToBudget("short", 100), "short");
});

test("formats few-shot examples", () => {
  assert.equal(
    fewShot([{ input: "2+2", output: "4" }, { input: "3+3", output: "6" }], { inputLabel: "Q", outputLabel: "A" }),
    "Q: 2+2\nA: 4\n\nQ: 3+3\nA: 6",
  );
});
