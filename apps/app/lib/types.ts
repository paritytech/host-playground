export type LogStatus = "success" | "error" | "info" | "pending";
export type TestOutcome =
  | "supported"
  | "unavailable"
  | "permission-denied"
  | "unsupported"
  | "precondition-missing"
  | "failed";

export interface LogEntry {
  id: string;
  timestamp: Date;
  action: string;
  status: LogStatus;
  message: string;
  details?: string;
  outcome?: TestOutcome;
}

export interface TestResult {
  success: boolean;
  message: string;
  details?: unknown;
  outcome?: TestOutcome;
}

export type TestLogger = (message: string) => void;

export type TestCategory =
  | "extension"
  | "accounts"
  | "signing"
  | "storage"
  | "permissions"
  | "statements"
  | "preimage"
  | "notifications"
  | "navigation"
  | "chain"
  | "contract"
  | "theme"
  | "locale"
  | "entropy"
  | "payments"
  | "auth"
  | "allowances";

/**
 * What a build fixes about its network. Genesis hashes are not here: the host
 * reports them, so a testnet reset needs no rebuild.
 */
export interface NetworkConfig {
  name: string;
  network: string;
  wsUrl: string;
  ss58Prefix: number;
  dotNsSuffix: string;
  papiNetworkId?: string;
  peopleWsUrl?: string;
  personhoodRingOwner?: string;
  peopleNetworkId?: string;
  bulletinWsUrl?: string;
}

/** The active network with the genesis hashes its host serves. */
export interface ChainConfig extends NetworkConfig {
  id: ChainId;
  /** Asset Hub, which every chain card runs on. */
  genesis: `0x${string}`;
  /** Absent when the host serves no People chain. */
  peopleGenesis?: `0x${string}`;
  /** Absent when the host serves no Bulletin chain. */
  bulletinGenesis?: `0x${string}`;
}

export interface TestArg {
  name: string;
  label: string;
  defaultValue: string | (() => Promise<string>);
}

/** Everything a test's `run` is handed. The runner always fills every field. */
export interface TestContext {
  chain: ChainConfig;
  log: TestLogger;
  /** Declared args with their `defaultValue` already resolved and applied. */
  args: Record<string, string>;
  /** Client-side navigation, for the tests that exercise in-app routing. */
  navigate: (path: string) => void;
}

export interface TestDefinition {
  id: string;
  name: string;
  description: string;
  api: string;
  args?: TestArg[];
  warning?: string;
  disabled?: string;
  /** Overrides the runner's default 30s cap — for live chain writes that wait on block inclusion. */
  timeoutMs?: number;
  category: TestCategory;
  run: (ctx: TestContext) => Promise<TestResult>;
}

export const NETWORKS = {
  PASEO_ASSETHUBNEXTV2: {
    name: "Paseo Next v2 Hub",
    network: "Testnet",
    wsUrl: "wss://paseo-asset-hub-next-rpc.polkadot.io",
    ss58Prefix: 0,
    dotNsSuffix: "paseo",
    peopleWsUrl: "wss://paseo-people-next-system-rpc.polkadot.io",
    personhoodRingOwner: "peopl.paseo",
    bulletinWsUrl: "wss://paseo-bulletin-next-rpc.polkadot.io",
  },
  PREVIEWNET_ASSETHUB: {
    name: "Previewnet Hub",
    network: "Testnet",
    wsUrl: "wss://previewnet.substrate.dev/asset-hub",
    ss58Prefix: 0,
    dotNsSuffix: "testnet",
    peopleWsUrl: "wss://previewnet.substrate.dev/people",
    personhoodRingOwner: "peopl.dot",
    bulletinWsUrl: "wss://previewnet.substrate.dev/bulletin",
  },
} as const satisfies Record<string, NetworkConfig>;

export type ChainId = keyof typeof NETWORKS;

// Named like the evm deploy scripts' networks, so one name picks both.
const CHAIN_ID_BY_NETWORK: Record<string, ChainId> = {
  "paseo-next-v2": "PASEO_ASSETHUBNEXTV2",
  previewnet: "PREVIEWNET_ASSETHUB",
};

export const ACTIVE_CHAIN_ID: ChainId =
  CHAIN_ID_BY_NETWORK[process.env.NEXT_PUBLIC_NETWORK ?? ""] ??
  "PREVIEWNET_ASSETHUB";

export const ACTIVE_NETWORK: NetworkConfig = NETWORKS[ACTIVE_CHAIN_ID];
