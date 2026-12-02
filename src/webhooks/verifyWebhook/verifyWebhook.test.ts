import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { WEBHOOK_ERROR_CODE } from "@/constants/errors";
import DreepError from "@/errors/DreepError";
import DreepWebhookSignatureError from "@/errors/DreepWebhookSignatureError";
import verifyWebhook from "@/webhooks/verifyWebhook";

/**
 * Both headers below were produced by the API's own signer
 * (dreep_server/src/services/webhooks/buildWebhookSignature) for these exact
 * bodies, secret and timestamp — they are not recorded from this
 * implementation. The asset body includes a non-ASCII filename so the Buffer
 * path is checked against the bytes the API actually signs.
 *
 * Regenerate them only by running the server's signer, never by copying what
 * this code produces.
 */
const SECRET = "whsec_6f1c2b9e4d8a7f30a1b2c3d4e5f60718293a4b5c6d7e8f9012345678abcdef90";
const TIMESTAMP = 1774118400;
const TOLERANCE_SECONDS = 300;

const ASSET_READY_BODY =
    '{"id":"8b0e7c2a-5f1d-4c3b-9a6e-2d4f8b1c7e90","type":"asset.ready","createdAt":"2026-03-21T18:40:00.000Z","projectId":"3c9d2e1f-7a6b-4c5d-8e9f-0a1b2c3d4e5f","data":{"asset":{"id":"2f928a3f-1d2a-4a2b-9c3d-4e5f60718293","type":"image","folderId":null,"filename":"café.jpg","mimetype":"image/jpeg","format":"jpg","sizeBytes":482113,"width":1600,"height":1067,"status":"ready","url":"https://cdn.dreep.cloud/api/v1/fetch/2f928a3f-1d2a-4a2b-9c3d-4e5f60718293.jpg","createdAt":"2026-03-21T18:39:58.000Z"}}}';
const ASSET_READY_HEADER =
    "t=1774118400,v1=4ad9aae4628f7c3dfb083d4afaaa7a69e8fd713b1ef5a09171338d3e597015ad";

const TEST_EVENT_BODY =
    '{"id":"1d7f3a52-9c0e-4b8a-a6d1-5e2f7c9b0a34","type":"webhook.test","createdAt":"2026-03-21T18:40:00.000Z","projectId":"3c9d2e1f-7a6b-4c5d-8e9f-0a1b2c3d4e5f","data":{"message":"This is a test event from Dreep","endpointId":"9a8b7c6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d"}}';
const TEST_EVENT_HEADER =
    "t=1774118400,v1=345a825ad218194a6bf53cac175406f5309856bb0ecc396eb17c94bde879b0d0";

const originalNow = Date.now;

/** Pins the clock `offsetSeconds` from the signature's timestamp. */
const freezeClock = (offsetSeconds = 0): void => {
    Date.now = () => (TIMESTAMP + offsetSeconds) * 1000;
};

afterEach(() => {
    Date.now = originalNow;
});

const isSignatureError =
    (code: string) =>
    (error: unknown): boolean =>
        error instanceof DreepWebhookSignatureError && error.code === code;

test("accepts the API's signature on a string body and returns the event", () => {
    freezeClock();

    const event = verifyWebhook({
        payload: ASSET_READY_BODY,
        header: ASSET_READY_HEADER,
        secret: SECRET,
    });

    assert.equal(event.type, "asset.ready");
    assert.equal(event.id, "8b0e7c2a-5f1d-4c3b-9a6e-2d4f8b1c7e90");
    if (event.type === "asset.ready") {
        assert.equal(event.data.asset.filename, "café.jpg");
    }
});

test("accepts the API's signature on a Buffer body", () => {
    freezeClock();

    const event = verifyWebhook({
        payload: Buffer.from(ASSET_READY_BODY, "utf8"),
        header: ASSET_READY_HEADER,
        secret: SECRET,
    });

    assert.equal(event.projectId, "3c9d2e1f-7a6b-4c5d-8e9f-0a1b2c3d4e5f");
});

test("accepts the API's signature on a test event in a Uint8Array", () => {
    freezeClock();

    const event = verifyWebhook({
        payload: new TextEncoder().encode(TEST_EVENT_BODY),
        header: TEST_EVENT_HEADER,
        secret: SECRET,
    });

    assert.equal(event.type, "webhook.test");
});

test("tolerates whitespace around the header's parts", () => {
    freezeClock();

    const header = ASSET_READY_HEADER.replace(",", ", ");

    assert.doesNotThrow(() =>
        verifyWebhook({ payload: ASSET_READY_BODY, header, secret: SECRET }),
    );
});

test("rejects a tampered body", () => {
    freezeClock();

    assert.throws(
        () =>
            verifyWebhook({
                payload: ASSET_READY_BODY.replace("482113", "482114"),
                header: ASSET_READY_HEADER,
                secret: SECRET,
            }),
        isSignatureError(WEBHOOK_ERROR_CODE.SIGNATURE_MISMATCH),
    );
});

test("rejects a re-serialised body, even with the same content", () => {
    freezeClock();

    assert.throws(
        () =>
            verifyWebhook({
                payload: JSON.stringify(JSON.parse(ASSET_READY_BODY), null, 2),
                header: ASSET_READY_HEADER,
                secret: SECRET,
            }),
        isSignatureError(WEBHOOK_ERROR_CODE.SIGNATURE_MISMATCH),
    );
});

test("rejects the wrong secret", () => {
    freezeClock();

    assert.throws(
        () =>
            verifyWebhook({
                payload: ASSET_READY_BODY,
                header: ASSET_READY_HEADER,
                secret: "whsec_not-the-right-one",
            }),
        isSignatureError(WEBHOOK_ERROR_CODE.SIGNATURE_MISMATCH),
    );
});

test("accepts a timestamp exactly at the tolerance and rejects one past it", () => {
    freezeClock(TOLERANCE_SECONDS);
    assert.doesNotThrow(() =>
        verifyWebhook({ payload: ASSET_READY_BODY, header: ASSET_READY_HEADER, secret: SECRET }),
    );

    freezeClock(TOLERANCE_SECONDS + 1);
    assert.throws(
        () => verifyWebhook({ payload: ASSET_READY_BODY, header: ASSET_READY_HEADER, secret: SECRET }),
        isSignatureError(WEBHOOK_ERROR_CODE.TIMESTAMP_OUT_OF_TOLERANCE),
    );
});

test("rejects a timestamp too far in the future", () => {
    freezeClock(-(TOLERANCE_SECONDS + 1));

    assert.throws(
        () => verifyWebhook({ payload: ASSET_READY_BODY, header: ASSET_READY_HEADER, secret: SECRET }),
        isSignatureError(WEBHOOK_ERROR_CODE.TIMESTAMP_OUT_OF_TOLERANCE),
    );
});

test("honours a custom tolerance", () => {
    freezeClock(600);

    assert.doesNotThrow(() =>
        verifyWebhook({
            payload: ASSET_READY_BODY,
            header: ASSET_READY_HEADER,
            secret: SECRET,
            toleranceSeconds: 600,
        }),
    );
});

// The timestamp is inside the signed content, so it can't be refreshed to get
// an old delivery past the tolerance check.
test("rejects a swapped timestamp", () => {
    freezeClock(1000);

    const header = ASSET_READY_HEADER.replace(`t=${TIMESTAMP}`, `t=${TIMESTAMP + 1000}`);

    assert.throws(
        () => verifyWebhook({ payload: ASSET_READY_BODY, header, secret: SECRET }),
        isSignatureError(WEBHOOK_ERROR_CODE.SIGNATURE_MISMATCH),
    );
});

// Same as the API's reference verifier: when v1 repeats, the last one is used.
test("uses the last v1 when the header repeats it", () => {
    freezeClock();

    const signature = ASSET_READY_HEADER.split("v1=")[1];

    assert.doesNotThrow(() =>
        verifyWebhook({
            payload: ASSET_READY_BODY,
            header: `t=${TIMESTAMP},v1=${"0".repeat(64)},v1=${signature}`,
            secret: SECRET,
        }),
    );
    assert.throws(
        () =>
            verifyWebhook({
                payload: ASSET_READY_BODY,
                header: `t=${TIMESTAMP},v1=${signature},v1=${"0".repeat(64)}`,
                secret: SECRET,
            }),
        isSignatureError(WEBHOOK_ERROR_CODE.SIGNATURE_MISMATCH),
    );
});

test("rejects a missing header", () => {
    freezeClock();

    for (const header of [undefined, null, ""]) {
        assert.throws(
            () => verifyWebhook({ payload: ASSET_READY_BODY, header, secret: SECRET }),
            isSignatureError(WEBHOOK_ERROR_CODE.MISSING_SIGNATURE),
        );
    }
});

test("rejects garbage headers", () => {
    freezeClock();

    for (const header of ["nonsense", `t=${TIMESTAMP},v1=`, "v1=abc", `t=soon,v1=abc`, `t=${TIMESTAMP}.5,v1=abc`]) {
        assert.throws(
            () => verifyWebhook({ payload: ASSET_READY_BODY, header, secret: SECRET }),
            isSignatureError(WEBHOOK_ERROR_CODE.MALFORMED_SIGNATURE),
        );
    }
});

test("rejects a signature of the wrong length without throwing a crypto error", () => {
    freezeClock();

    assert.throws(
        () =>
            verifyWebhook({
                payload: ASSET_READY_BODY,
                header: `t=${TIMESTAMP},v1=abc`,
                secret: SECRET,
            }),
        isSignatureError(WEBHOOK_ERROR_CODE.SIGNATURE_MISMATCH),
    );
});

test("refuses parsed JSON instead of the raw body", () => {
    freezeClock();

    assert.throws(
        () =>
            verifyWebhook({
                payload: JSON.parse(ASSET_READY_BODY),
                header: ASSET_READY_HEADER,
                secret: SECRET,
            }),
        (error: unknown) =>
            error instanceof DreepError && !(error instanceof DreepWebhookSignatureError),
    );
});

test("throws when no secret is given", () => {
    assert.throws(
        () => verifyWebhook({ payload: ASSET_READY_BODY, header: ASSET_READY_HEADER, secret: "" }),
        (error: unknown) => error instanceof DreepError,
    );
});
