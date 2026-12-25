import { describe, expect, it, jest } from "@jest/globals";
import { ApiClientError, Response } from "@mittwald/api-client-commons";
import { fetchAllPages, PageParameters } from "./pagination.js";

type PageResponse = Response<number[], 200 | 403>;

function response(
  data: number[],
  totalCount?: number,
  status: 200 | 403 = 200,
): PageResponse {
  const headers = new Map<string, string>();
  if (totalCount !== undefined) {
    headers.set("x-pagination-totalcount", String(totalCount));
  }

  return {
    status,
    data,
    headers: { get: (name: string) => headers.get(name.toLowerCase()) },
  } as unknown as PageResponse;
}

/** Simulates a list operation that returns at most `maxLimit` items. */
function pagedSource(
  items: number[],
  { withTotalCount = true, maxLimit = Infinity } = {},
) {
  return jest.fn(async ({ limit, skip }: PageParameters) =>
    response(
      items.slice(skip, skip + Math.min(limit, maxLimit)),
      withTotalCount ? items.length : undefined,
    ),
  );
}

describe("fetchAllPages", () => {
  it("fetches pages until the total count is reached", async () => {
    const requestPage = pagedSource([1, 2, 3, 4]);

    const result = await fetchAllPages(requestPage, 2);

    expect(result).toEqual([1, 2, 3, 4]);
    expect(requestPage.mock.calls.map(([page]) => page)).toEqual([
      { limit: 2, skip: 0 },
      { limit: 2, skip: 2 },
    ]);
  });

  it("keeps fetching when the API returns fewer items than requested", async () => {
    const requestPage = pagedSource([1, 2, 3, 4, 5], { maxLimit: 2 });

    const result = await fetchAllPages(requestPage, 3);

    expect(result).toEqual([1, 2, 3, 4, 5]);
  });

  it("stops at the first short page without a total count", async () => {
    const requestPage = pagedSource([1, 2, 3, 4, 5], { withTotalCount: false });

    const result = await fetchAllPages(requestPage, 2);

    expect(result).toEqual([1, 2, 3, 4, 5]);
    expect(requestPage).toHaveBeenCalledTimes(3);
  });

  it("stops at an empty page even if the total count says otherwise", async () => {
    const requestPage = jest.fn(async ({ skip }: PageParameters) =>
      response(skip === 0 ? [1, 2] : [], 10),
    );

    expect(await fetchAllPages(requestPage, 2)).toEqual([1, 2]);
    expect(requestPage).toHaveBeenCalledTimes(2);
  });

  it("returns an empty list when there are no items", async () => {
    const requestPage = pagedSource([]);

    expect(await fetchAllPages(requestPage, 2)).toEqual([]);
    expect(requestPage).toHaveBeenCalledTimes(1);
  });

  it("fails on an unsuccessful response", async () => {
    const requestPage = jest.fn(async () => response([], undefined, 403));

    await expect(fetchAllPages(requestPage)).rejects.toBeInstanceOf(
      ApiClientError,
    );
  });
});
