import { vi } from "vitest";

export type Route = (url: URL) => unknown | undefined;

/**
 * Stubs global fetch with a router. Each route returns a JSON body (or a full
 * Response) for a URL, or undefined to fall through. Unmatched requests fail the test loudly.
 */
export const mockFetch = (route: Route) => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url,
    );
    const body = route(url);

    if (body === undefined) {
      throw new Error(`Unexpected request: ${url.href}`);
    }
    if (body instanceof Response) {
      return body;
    }

    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  });

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

export const requestedUrls = (fetchMock: ReturnType<typeof mockFetch>) =>
  fetchMock.mock.calls.map(([input]) => {
    const url = new URL(
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url,
    );
    return url;
  });
