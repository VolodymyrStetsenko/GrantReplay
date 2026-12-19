#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
import {parseCase} from "./parse.mjs";
import {readFileSync, statSync} from "node:fs";
import {evaluate, coverage} from "./engine.mjs";
import {cases} from "./cases.mjs";

const args = process.argv.slice(2);
const print = data => console.log(JSON.stringify(data, null, 2));
try {
  if (args.length !== 1 && !(args.length === 2 && args[0] === "--coverage")) throw Error("Usage: node replay/cli.mjs <case.json|--suite|--coverage>");
  if (args[0] === "--suite") {
    print(cases.map(({title, input}) => ({title, ...evaluate(input)})));
  } else if (args[0] === "--coverage" && args.length === 1) {
    print(coverage(cases.map(c => c.input)));
  } else {
    const file = statSync(args.at(-1));
    if (!file.isFile() || file.size > 65536) throw Error("Expected a regular file up to 64 KiB");
    const input = parseCase(new TextDecoder("utf-8", {fatal: true}).decode(readFileSync(args.at(-1))));
    const result = args.length === 2 ? coverage(input) : evaluate(input);
    print(result);
    if (result.failed?.length) process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
