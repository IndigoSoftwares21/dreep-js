import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { QUERY_PARAM } from "@/constants/api";
import DreepError from "@/errors/DreepError";
import buildSignedBucketUrl from "@/url/buildSignedBucketUrl";

/**
 * Every signature below was produced by the API's own bucket-path signer
 * (dreep_server/src/utils/buildBucketPathSignaturePayload) for the same
 * inputs — they are not recorded from this implementation.
 *
 * A failure here means the SDK and the API disagree about what gets signed,
 * and every signed bucket link of that shape will 403 in production.
 * Regenerate these only by running the server's signer.
 */
const BASE_URL = "https://images.acme.com";
const KEY = "photos/cat.heic";
const SIGNING_SECRET = "test-signing-secret";
const EXPIRES = 1774118400;
const EXPIRES_IN = 3600;

const originalNow = Date.now;

/** Pins the clock so `expires` is deterministic. */
const freezeClock = (): void => {
    Date.now = () => (EXPIRES - EXPIRES_IN) * 1000;
};

afterEach(() => {
    Date.now = originalNow;
});

const sign = (key: string, transform?: Parameters<typeof buildSignedBucketUrl>[0]["transform"]): URL => {
    freezeClock();
    return new URL(
        buildSignedBucketUrl({
            target: { baseUrl: BASE_URL, key },
            signingSecret: SIGNING_SECRET,
            expiresIn: EXPIRES_IN,
            transform,
        }),
    );
};

test("matches the API's signature for the original", () => {
    const url = sign(KEY);

    assert.equal(url.searchParams.get(QUERY_PARAM.SIGNATURE), "3fd3382b2b2a1c372a9a9cd045b372d7779caf200198d22b9454c6bfa5ee8e8e");
    assert.equal(url.searchParams.get(QUERY_PARAM.EXPIRES), String(EXPIRES));
    assert.equal(url.pathname, "/photos/cat.heic");
});

test("matches the API's signature for a snapped width and format", () => {
    const url = sign(KEY, { width: 803, format: "webp" });

    assert.equal(url.searchParams.get(QUERY_PARAM.SIGNATURE), "e218bff7d35a91ebadcd803aebaab382556508a43ba71b9432103531afbaa350");
    assert.equal(url.searchParams.get(QUERY_PARAM.WIDTH), "803");
    assert.equal(url.searchParams.get(QUERY_PARAM.FORMAT), "webp");
});

test("matches the API's signature for a preset", () => {
    const url = sign(KEY, { preset: "thumb" });

    assert.equal(url.searchParams.get(QUERY_PARAM.SIGNATURE), "f1af351994e5d591a8a102211f1a26bcd4c4ca7812d16132f9308703a6182a0f");
    assert.equal(url.searchParams.get(QUERY_PARAM.PRESET), "thumb");
});

test("signs the unencoded key and encodes each path segment", () => {
    const url = sign("products/summer sale/café #1.jpg", { width: 400 });

    assert.equal(url.searchParams.get(QUERY_PARAM.SIGNATURE), "779e15687833cd1c98d68239db994f3065c292acf72e396a965aac9e5d52a978");
    assert.equal(url.pathname, "/products/summer%20sale/caf%C3%A9%20%231.jpg");
});

test("works under a project's Dreep path and tolerates stray slashes", () => {
    freezeClock();
    const url = new URL(
        buildSignedBucketUrl({
            target: { baseUrl: "https://cdn.dreep.cloud/acme-a1b2c3/", key: `/${KEY}` },
            signingSecret: SIGNING_SECRET,
            expiresIn: EXPIRES_IN,
        }),
    );

    assert.equal(url.pathname, "/acme-a1b2c3/photos/cat.heic");
    assert.equal(url.searchParams.get(QUERY_PARAM.SIGNATURE), "3fd3382b2b2a1c372a9a9cd045b372d7779caf200198d22b9454c6bfa5ee8e8e");
});

test("throws without a signing secret", () => {
    assert.throws(
        () => buildSignedBucketUrl({ target: { baseUrl: BASE_URL, key: KEY }, signingSecret: undefined, expiresIn: EXPIRES_IN }),
        DreepError,
    );
});

test("throws without a key", () => {
    assert.throws(
        () => buildSignedBucketUrl({ target: { baseUrl: BASE_URL, key: "/" }, signingSecret: SIGNING_SECRET, expiresIn: EXPIRES_IN }),
        DreepError,
    );
});
