/**
 * The parts of XMLHttpRequest the browser upload uses. Declared here because
 * adding TypeScript's DOM library would let server code use browser globals
 * without a type error.
 */
export interface UploadXhr {
  readonly status: number;
  readonly responseText: string;
  readonly upload: {
    onprogress: ((event: { loaded: number }) => void) | null;
    onload: (() => void) | null;
  };
  onload: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  open(method: string, url: string): void;
  setRequestHeader(name: string, value: string): void;
  send(body: Blob): void;
  abort(): void;
}
