import assert from "node:assert/strict";
import { test } from "node:test";
import toDreepUrl from "@/url/toDreepUrl";

const FROM = "https://images.example.com";
const TO = "https://cdn.dreep.cloud/acme-a1b2c3";

test("swaps the base and keeps the path", () => {
  assert.equal(
    toDreepUrl(`${FROM}/products/1.jpg`, { from: FROM, to: TO }),
    `${TO}/products/1.jpg`,
  );
});

test("turns /cdn-cgi/image/ into /_img/ and keeps the options", () => {
  assert.equal(
    toDreepUrl(`${FROM}/cdn-cgi/image/width=400,format=webp/products/1.jpg`, { from: FROM, to: TO }),
    `${TO}/_img/width=400,format=webp/products/1.jpg`,
  );
});

test("keeps the query string", () => {
  assert.equal(
    toDreepUrl(`${FROM}/products/1.jpg?width=400`, { from: FROM, to: TO }),
    `${TO}/products/1.jpg?width=400`,
  );
});

test("works when keeping your own domain", () => {
  assert.equal(
    toDreepUrl(`${FROM}/cdn-cgi/image/width=400/products/1.jpg`, { from: FROM, to: FROM }),
    `${FROM}/_img/width=400/products/1.jpg`,
  );
});

test("ignores trailing slashes on the bases", () => {
  assert.equal(
    toDreepUrl(`${FROM}/products/1.jpg`, { from: `${FROM}/`, to: `${TO}/` }),
    `${TO}/products/1.jpg`,
  );
});

test("leaves other URLs unchanged", () => {
  const other = "https://elsewhere.example/products/1.jpg";
  assert.equal(toDreepUrl(other, { from: FROM, to: TO }), other);
});

test("doesn't match a domain that only starts the same way", () => {
  const lookalike = "https://images.example.com.evil.net/products/1.jpg";
  assert.equal(toDreepUrl(lookalike, { from: FROM, to: TO }), lookalike);
});

test("leaves /cdn-cgi/ elsewhere in the path alone", () => {
  assert.equal(
    toDreepUrl(`${FROM}/docs/cdn-cgi/image/notes.png`, { from: FROM, to: TO }),
    `${TO}/docs/cdn-cgi/image/notes.png`,
  );
});
