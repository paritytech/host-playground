import { beforeEach, describe, expect, it, vi } from "vitest";
import { NETWORKS, type TestContext } from "../types";
import { accountTests } from "./accounts";
import {
  accounts,
  findRegisteredRingVrfKeyHandle,
  PRODUCT_ALIAS_CONTEXT_SUFFIX,
  PRODUCT_ALIAS_RING_OWNER,
} from "./shared";

const RING = {
  chainId: "0x01",
  junctions: [{ tag: "PalletInstance", value: 67 }],
};

vi.mock("./shared", () => ({
  accounts: vi.fn(),
  findRegisteredRingVrfKeyHandle: vi.fn(),
  error: (message: string, details?: unknown) => ({
    success: false,
    message,
    details,
  }),
  PRODUCT_ALIAS_CONTEXT_SUFFIX: { tag: "Index", value: 0 },
  PRODUCT_ALIAS_RING_OWNER: "peopl.dot",
  personhoodRing: (chainId: string) => ({
    chainId,
    junctions: [{ tag: "PalletInstance", value: 67 }],
  }),
  sdkErrorMessage: (value: unknown) => String(value),
  getSelfDotNs: async () => "host-playground.dot",
  success: (message: string, details?: unknown) => ({
    success: true,
    message,
    details,
  }),
}));

const aliasTest = accountTests.find(
  (test) => test.id === "accounts-provider-alias",
);

if (!aliasTest) {
  throw new Error("accounts-provider-alias flow is missing");
}

const context: TestContext = {
  args: {},
  chain: {
    ...NETWORKS.PREVIEWNET_ASSETHUB,
    id: "PREVIEWNET_ASSETHUB",
    genesis: "0x02",
    peopleGenesis: "0x01",
  },
  log: vi.fn(),
  navigate: vi.fn(),
};

describe("accounts-provider-alias", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes the host-issued ring key handle in the alias request", async () => {
    const handle = { opaque: true };
    const getProductAccountAlias = vi.fn().mockReturnValue({
      match: vi.fn().mockResolvedValue({
        success: true,
        message: "Account alias retrieved",
      }),
    });
    vi.mocked(accounts).mockResolvedValue({
      getProductAccountAlias,
    } as never);
    vi.mocked(findRegisteredRingVrfKeyHandle).mockResolvedValue({
      ok: true,
      handle,
    } as never);

    const result = await aliasTest.run(context);

    expect(result.success).toBe(true);
    expect(findRegisteredRingVrfKeyHandle).toHaveBeenCalledWith(
      expect.anything(),
      PRODUCT_ALIAS_RING_OWNER,
      RING,
    );
    expect(getProductAccountAlias).toHaveBeenCalledWith(
      handle,
      {
        productId: "host-playground.dot",
        suffix: PRODUCT_ALIAS_CONTEXT_SUFFIX,
      },
      RING,
    );
  });
});
