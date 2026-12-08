import { getHostChainInfo } from "@parity/product-sdk/host";
import { ACTIVE_CHAIN_ID, ACTIVE_NETWORK, type ChainConfig } from "./types";

/**
 * The active network with the genesis hashes its host serves, so a testnet
 * reset reaches the cards without a rebuild.
 *
 * Rejects when the host reports no Asset Hub, which every chain card runs on.
 */
export async function resolveActiveChain(): Promise<ChainConfig> {
  // The SDK caches the answer for the connection, so each card can ask.
  const info = await getHostChainInfo(["AssetHub", "People", "Bulletin"]);
  const genesis = info?.chains.AssetHub;
  if (!genesis) {
    throw new Error(
      "The host reports no Asset Hub for this network, so the chain cards have nothing to run on",
    );
  }
  return {
    ...ACTIVE_NETWORK,
    id: ACTIVE_CHAIN_ID,
    genesis,
    peopleGenesis: info.chains.People,
    bulletinGenesis: info.chains.Bulletin,
  };
}
