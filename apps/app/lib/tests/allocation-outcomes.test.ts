import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as HostSdk from "@parity/product-sdk/host";

const requestResourceAllocation = vi.hoisted(() => vi.fn());

vi.mock("@parity/product-sdk/host", async (importOriginal) => ({
  ...(await importOriginal<typeof HostSdk>()),
  requestResourceAllocation,
}));

import { runResourceAllocation } from "./shared";

const smartContract = {
  tag: "SmartContractAllowance" as const,
  value: { tag: "Index" as const, value: 0 },
};

describe("resource allocation outcomes", () => {
  beforeEach(() => {
    requestResourceAllocation.mockReset();
  });

  it("reports Allocated as supported", async () => {
    requestResourceAllocation.mockResolvedValue({
      ok: true,
      value: ["Allocated"],
    });

    await expect(runResourceAllocation([smartContract])).resolves.toMatchObject(
      {
        success: true,
        outcome: "supported",
      },
    );
  });

  it("does not report NotAvailable as success", async () => {
    requestResourceAllocation.mockResolvedValue({
      ok: true,
      value: ["NotAvailable"],
    });

    await expect(runResourceAllocation([smartContract])).resolves.toMatchObject(
      {
        success: false,
        outcome: "unavailable",
      },
    );
  });

  it("classifies explicit rejection separately", async () => {
    requestResourceAllocation.mockResolvedValue({
      ok: true,
      value: ["Rejected"],
    });

    await expect(runResourceAllocation([smartContract])).resolves.toMatchObject(
      {
        success: false,
        outcome: "permission-denied",
      },
    );
  });
});
