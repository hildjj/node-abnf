import * as abnf from "../lib/abnf.js";
import * as fs from "fs";
import * as path from "path";
import * as stream from "stream";
import { fileURLToPath } from "url";
import { removeLoc } from "../lib/utils.js";
import { test } from "node:test";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CORE = path.resolve(__dirname, "..", "examples", "core.abnf");

test("parseString error", t => {
  t.assert.throws(() => abnf.parseString("foo =="), {
    message: /Expected "/,
  });
});

test("parseFile", t => {
  const rules = abnf.parseFile(CORE);
  t.assert.snapshot(removeLoc(rules));
});

test("parseStream", async t => {
  const s = fs.createReadStream(CORE);
  let rules = await abnf.parseStream(s, CORE);
  t.assert.ok((typeof rules === "object") && rules);

  let r = new stream.Readable({
    read() {
      this.push(null);
    },
  });
  rules = await abnf.parseStream(r, "empty");
  t.assert.deepStrictEqual(rules.defs, {});

  r = new stream.Readable({
    read() {
      this.push("foo =");
      this.push("%x20\n");
      this.push(null);
    },
  });
  rules = await abnf.parseStream(r, "empty");
  t.assert.strictEqual("FOO" in rules.defs, true);

  r = new stream.Readable({
    read() {
      this.push("foo =");
      this.push(null);
    },
  });
  await t.assert.rejects(() => abnf.parseStream(r, "error"));
});

test("checkRefs", t => {
  const rules = abnf.parseFile(CORE);
  const res = abnf.checkRefs(rules);
  t.assert.strictEqual(Array.isArray(res), true);
  t.assert.strictEqual(res.length, 8);

  const badRules = abnf.parseString(`
BAR = BOO
`);
  const badRes = abnf.checkRefs(badRules);
  t.assert.strictEqual(Array.isArray(badRes), true);
  t.assert.strictEqual(badRes.length, 1);

  const goodRules = abnf.parseString(`
BAR = "bar"
`);
  const goodRes = abnf.checkRefs(goodRules);
  t.assert.strictEqual(goodRes, null);
});
