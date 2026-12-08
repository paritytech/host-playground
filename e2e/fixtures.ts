/**
 * Playwright fixture that embeds the app in the test host from
 * `@parity/truapi-host/testing`.
 *
 * The host runs the TrUAPI core itself, so the product reaches it over the
 * MessagePort that `@parity/truapi/sandbox` handshakes for. The app gets that
 * transport from `@parity/product-sdk-host`, which pins the same truapi 0.24
 * minor as `@parity/truapi-host`. The two must agree: a mismatch fails every
 * call with `MalformedFrame`.
 */
import { test as base, expect } from "@playwright/test";
import {
  createTestHostFixture,
  PASEO_ASSET_HUB,
  type TestHost,
} from "@parity/truapi-host/testing/playwright";
import { NETWORKS } from "../apps/app/lib/types";

export const PRODUCT_URL = "http://localhost:5199";
export const PRODUCT_ID = "localhost:5199";

// The test host is the host here, so it names the chains it serves, as a real
// host's stack does. The app reads these hashes back through getChainInfo.
// Re-pin from `chain_getBlockHash(0)` after a Paseo reset.
export const PASEO = {
  ...PASEO_ASSET_HUB,
  rpcUrl: NETWORKS.PASEO_ASSETHUBNEXTV2.wsUrl,
};

// The host routes a chain call by genesis hash and answers `supportedChains()`
// from this list, so a role the product reaches for has to be registered here.
// Preimage submit and lookup travel over the bulletin chain. Without this entry
// the host refuses them with "no chain configured for genesis 0x00..00".
export const PASEO_BULLETIN = {
  id: "paseo-bulletin",
  name: "Paseo Bulletin",
  genesisHash:
    "0x8cfe6717dc4becfda2e13c488a1e2061ff2dfee96e7d031157f72d36716c0a22",
  rpcUrl: NETWORKS.PASEO_ASSETHUBNEXTV2.bulletinWsUrl,
  tokenSymbol: PASEO_ASSET_HUB.tokenSymbol,
  tokenDecimals: PASEO_ASSET_HUB.tokenDecimals,
};

// The statement store lives on the People chain, and the host serves it in-page
// (`loopbackStatements`) only for a network whose id ends in `-people`. Without
// this entry a statement submit is never answered and the card times out.
export const PASEO_PEOPLE = {
  id: "paseo-people",
  name: "Paseo People",
  genesisHash:
    "0x4a2b5b737de1da59e209b0000a876ec2fa20035dc34fd292a848da32d255ad48",
  rpcUrl: NETWORKS.PASEO_ASSETHUBNEXTV2.peopleWsUrl,
  tokenSymbol: PASEO_ASSET_HUB.tokenSymbol,
  tokenDecimals: PASEO_ASSET_HUB.tokenDecimals,
};

const bobFixture = createTestHostFixture({
  productUrl: PRODUCT_URL,
  accounts: ["bob"],
  networks: [PASEO, PASEO_BULLETIN, PASEO_PEOPLE],
  // The id the core binds the product under; the app reads it back through
  // `system.getProductContext`, so under Playwright it calls itself
  // 'localhost:5199', which is what the desktop binds a local product under.
  //
  // The core treats a 'localhost:' id as a dev caller and stops checking the
  // identifier a call names. See gate.spec.ts, which pins the strict path this
  // therefore cannot cover.
  //
  // The product account is derived from (bob's session root, this id), so it
  // is not the well-known //Bob and starts empty on both chains.
  productId: PRODUCT_ID,
});

export const test = base.extend<{ testHost: TestHost }>(bobFixture);
export { expect };
