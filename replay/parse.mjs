// SPDX-License-Identifier: Apache-2.0
// Validate syntax first. Count decoded keys within each object before using
// the parsed object so a duplicate cannot silently replace an earlier value.
export function parseCase(text) {
  const value = JSON.parse(text);
  const stack = [];
  for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}]/g)) {
    if (token === "{") stack.push(new Set());
    else if (token === "}") stack.pop();
    else if (token.endsWith(":")) {
      const key = JSON.parse(token.slice(0, -1));
      if (stack.at(-1).has(key)) throw new TypeError("Duplicate field");
      stack.at(-1).add(key);
    }
  }
  return value;
}
