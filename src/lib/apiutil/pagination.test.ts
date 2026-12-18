import { describe, expect, it, jest } from "@jest/globals";
import { fetchAllPages, PageParameters } from "./pagination.js";

function pagedSource(items: number[]) {
  return jest.fn(async ({ limit, skip }: PageParameters) =>
    items.slice(skip, skip + limit),
  );
}

describe("fetchAllPages", () => {
  it("fetches pages until a page is not full", async () => {
    const fetchPage = pagedSource([1, 2, 3, 4, 5]);

    const result = await fetchAllPages(fetchPage, 2);

    expect(result).toEqual([1, 2, 3, 4, 5]);
    expect(fetchPage.mock.calls.map(([page]) => page)).toEqual([
      { limit: 2, skip: 0 },
      { limit: 2, skip: 2 },
      { limit: 2, skip: 4 },
    ]);
  });

  it("fetches one more (empty) page when the last page is full", async () => {
    const fetchPage = pagedSource([1, 2, 3, 4]);

    const result = await fetchAllPages(fetchPage, 2);

    expect(result).toEqual([1, 2, 3, 4]);
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it("returns an empty list when there are no items", async () => {
    const fetchPage = pagedSource([]);

    expect(await fetchAllPages(fetchPage, 2)).toEqual([]);
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("passes on errors of a page", async () => {
    const fetchPage = jest.fn(async () => {
      throw new Error("boom");
    });

    await expect(fetchAllPages(fetchPage)).rejects.toThrow("boom");
  });
});
