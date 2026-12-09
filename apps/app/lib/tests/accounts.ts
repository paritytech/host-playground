import { toHex } from "polkadot-api/utils";
import type { TestDefinition } from "@/lib/types";
import {
  accounts,
  error,
  findRegisteredRingVrfKeyHandle,
  PRODUCT_ALIAS_CONTEXT_SUFFIX,
  PRODUCT_ALIAS_RING_OWNER,
  personhoodRing,
  sdkErrorMessage,
  getSelfDotNs,
  success,
} from "./shared";

export const accountTests: TestDefinition[] = [
  {
    id: "accounts-provider-product",
    name: "Get Product Account",
    description: "Gets a product account via getAccountsProvider",
    api: "accountsProvider.getProductAccount(dotNsIdentifier)",
    args: [
      {
        name: "dotNsIdentifier",
        label: "DotNS ID",
        defaultValue: getSelfDotNs,
      },
    ],
    category: "accounts",
    async run({ args }) {
      const accountsProvider = await accounts();
      const result = await accountsProvider.getProductAccount(
        args.dotNsIdentifier,
      );

      return result.match(
        (account) =>
          success("Product account:", {
            publicKey: toHex(account.publicKey),
          }),
        (err) => error(sdkErrorMessage(err), err),
      );
    },
  },
  {
    id: "accounts-provider-legacy",
    name: "Get Legacy Accounts",
    description: "Gets legacy accounts via getAccountsProvider",
    api: "accountsProvider.getLegacyAccounts()",
    category: "accounts",
    async run() {
      const accountsProvider = await accounts();
      const result = await accountsProvider.getLegacyAccounts();

      return result.match(
        (legacyAccounts) =>
          success(
            "Legacy accounts:",
            legacyAccounts.map((account) => ({
              name: account.name,
              publicKey: toHex(account.publicKey),
            })),
          ),
        (err) => error(sdkErrorMessage(err), err),
      );
    },
  },
  {
    id: "accounts-provider-alias",
    name: "Get Product Account Alias",
    description:
      "Selects the personhood product's registered People Lite key and gets this product's contextual alias",
    api: "accountsProvider.listRingVrfKeys(owner) → getProductAccountAlias(keyHandle, context, ringLocation)",
    category: "accounts",
    async run({ chain }) {
      if (!chain.peopleGenesis) {
        return error(
          `The host serves no People chain for ${chain.name}, where the personhood rings live.`,
        );
      }
      const ring = personhoodRing(chain.peopleGenesis);
      const accountsProvider = await accounts();
      const key = await findRegisteredRingVrfKeyHandle(
        accountsProvider,
        PRODUCT_ALIAS_RING_OWNER,
        ring,
      );
      if (!key.ok) return key.result;
      const result = await accountsProvider.getProductAccountAlias(
        key.handle,
        {
          productId: await getSelfDotNs(),
          suffix: PRODUCT_ALIAS_CONTEXT_SUFFIX,
        },
        ring,
      );

      return result.match(
        (alias) =>
          success("Account alias retrieved", {
            context: toHex(alias.context),
            alias: toHex(alias.alias),
          }),
        (err) => error(sdkErrorMessage(err), err),
      );
    },
  },
  {
    id: "accounts-provider-product-signer",
    name: "Product Account Signer",
    description: "Creates a PAPI TxCreator for a product account",
    api: "accountsProvider.getProductAccountSigner(account)",
    args: [
      {
        name: "dotNsIdentifier",
        label: "DotNS ID",
        defaultValue: getSelfDotNs,
      },
    ],
    category: "accounts",
    async run({ args }) {
      const accountsProvider = await accounts();
      const accountResult = await accountsProvider.getProductAccount(
        args.dotNsIdentifier,
      );

      return accountResult.match(
        (account) => {
          const signer = accountsProvider.getProductAccountSigner(account);
          return success("Product account signer created", {
            publicKey: toHex(signer.publicKey),
          });
        },
        (err) => error(sdkErrorMessage(err), err),
      );
    },
  },
  {
    id: "accounts-provider-connection-status",
    name: "Account Connection Status",
    description: "Subscribes to account connection status changes (5s)",
    api: "accountsProvider.subscribeAccountConnectionStatus(callback)",
    category: "accounts",
    async run() {
      const accountsProvider = await accounts();

      return new Promise((resolve) => {
        const statuses: string[] = [];
        const subscription = accountsProvider.subscribeAccountConnectionStatus(
          (status) => {
            statuses.push(status);
          },
        );

        setTimeout(() => {
          subscription.unsubscribe();
          resolve(
            success(`Received ${statuses.length} status updates`, statuses),
          );
        }, 5000);
      });
    },
  },
];
