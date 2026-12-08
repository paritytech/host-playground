/**
 * Fixture for the product-account gate, bound under a deployed-style DotNS
 * identifier rather than the local host:port the rest of the suite uses.
 *
 * The core stops checking which identifier a call names as soon as the product
 * is a 'localhost:' one, so [fixtures.ts](./fixtures.ts) cannot reach the
 * refusal path at all. Binding the product under a `.dot` identifier is what
 * turns the check back on.
 */
import { test as base, expect } from "@playwright/test";
import {
  createTestHostFixture,
  type TestHost,
} from "@parity/truapi-host/testing/playwright";
import { PASEO } from "./fixtures";

export const BOUND_PRODUCT_ID = "host-playground.dot";
export const FOREIGN_PRODUCT_ID = "someone-else.dot";

export const test = base.extend<{ testHost: TestHost }>(
  createTestHostFixture({
    productUrl: "http://localhost:5199",
    accounts: ["bob"],
    networks: [PASEO],
    productId: BOUND_PRODUCT_ID,
  }),
);
export { expect };
