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

const SOMAPIX_URL =
  "https://r2.somapix.com/i/lightbox/events/VkS91V8vFI82O9L5Htgn/photos/1781358854105-9oud13460-A9003814A90B.jpg";
const SOMAPIX_PATH = "/events/VkS91V8vFI82O9L5Htgn/photos/1781358854105-9oud13460-A9003814A90B.jpg";
const PRESET_FROM = "https://r2.somapix.com/i/:preset";
const PRESET_TO = "https://dr.somapix.com";

test("turns a preset in the path into its listed settings", () => {
  assert.equal(
    toDreepUrl(SOMAPIX_URL, {
      from: PRESET_FROM,
      to: PRESET_TO,
      presets: { lightbox: { width: 1600, format: "webp" } },
    }),
    `${PRESET_TO}${SOMAPIX_PATH}?format=webp&width=1600`,
  );
});

test("turns an unlisted preset into a Dreep preset of the same name", () => {
  assert.equal(
    toDreepUrl(SOMAPIX_URL, { from: PRESET_FROM, to: PRESET_TO }),
    `${PRESET_TO}${SOMAPIX_PATH}?p=lightbox`,
  );
});

test("lets a preset's settings win over transform", () => {
  assert.equal(
    toDreepUrl(SOMAPIX_URL, {
      from: PRESET_FROM,
      to: PRESET_TO,
      presets: { lightbox: { width: 1600 } },
      transform: { width: 400, format: "webp" },
    }),
    `${PRESET_TO}${SOMAPIX_PATH}?format=webp&width=1600`,
  );
});

test("applies transform to URLs without a preset", () => {
  assert.equal(
    toDreepUrl(`${FROM}/products/1.jpg`, { from: FROM, to: TO, transform: { width: 800, format: "webp" } }),
    `${TO}/products/1.jpg?format=webp&width=800`,
  );
});

test("keeps an existing query when adding options", () => {
  assert.equal(
    toDreepUrl(`${FROM}/products/1.jpg?v=3`, { from: FROM, to: TO, transform: { width: 800 } }),
    `${TO}/products/1.jpg?v=3&width=800`,
  );
});

test("leaves a URL with no file after the preset unchanged", () => {
  const bare = "https://r2.somapix.com/i/lightbox";
  assert.equal(toDreepUrl(bare, { from: PRESET_FROM, to: PRESET_TO }), bare);
  assert.equal(toDreepUrl(`${bare}/`, { from: PRESET_FROM, to: PRESET_TO }), `${bare}/`);
});

test("leaves URLs outside the preset pattern unchanged", () => {
  const other = "https://r2.somapix.com/other/lightbox/1.jpg";
  assert.equal(toDreepUrl(other, { from: PRESET_FROM, to: PRESET_TO }), other);
});

test("matches a preset in the middle of the pattern", () => {
  assert.equal(
    toDreepUrl("https://img.example.com/s/thumb/v1/a.png", {
      from: "https://img.example.com/s/:preset/v1",
      to: TO,
    }),
    `${TO}/a.png?p=thumb`,
  );
});
