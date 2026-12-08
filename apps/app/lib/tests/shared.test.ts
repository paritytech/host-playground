import { describe, expect, it } from "vitest";
import { paseo_individuality } from "@parity/product-sdk-descriptors/paseo-individuality";
import { ACTIVE_CHAIN_ID, NETWORKS } from "../types";
import {
  peopleChainDescriptor,
  personhoodRing,
  PRODUCT_ALIAS_RING_OWNER,
} from "./shared";

const HOST_PEOPLE_GENESIS = "0x01" as const;

describe("People chain configuration", () => {
  it("binds the Paseo People descriptor to the genesis the host serves", () => {
    const descriptor = peopleChainDescriptor({
      id: "PASEO_ASSETHUBNEXTV2",
      peopleGenesis: HOST_PEOPLE_GENESIS,
    });

    expect(descriptor).toEqual({
      ...paseo_individuality,
      genesis: HOST_PEOPLE_GENESIS,
    });
  });

  it("has no People descriptor where the host serves no People chain", () => {
    expect(
      peopleChainDescriptor({ id: "PASEO_ASSETHUBNEXTV2" }),
    ).toBeUndefined();
  });

  it("has no People descriptor on Previewnet", () => {
    expect(
      peopleChainDescriptor({
        id: "PREVIEWNET_ASSETHUB",
        peopleGenesis: HOST_PEOPLE_GENESIS,
      }),
    ).toBeUndefined();
  });

  it("names the host's People chain in the personhood ring", () => {
    expect(personhoodRing(HOST_PEOPLE_GENESIS).chainId).toBe(
      HOST_PEOPLE_GENESIS,
    );
  });

  it("uses each network's personhood ring owner", () => {
    expect(NETWORKS.PASEO_ASSETHUBNEXTV2.personhoodRingOwner).toBe(
      "peopl.paseo",
    );
    expect(NETWORKS.PREVIEWNET_ASSETHUB.personhoodRingOwner).toBe("peopl.dot");
    expect(PRODUCT_ALIAS_RING_OWNER).toBe(
      NETWORKS[ACTIVE_CHAIN_ID].personhoodRingOwner,
    );
  });
});
