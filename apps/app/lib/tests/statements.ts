import { createProofAuthorized } from "@parity/product-sdk/host";
import type { TestDefinition } from "@/lib/types";
import {
  createExpiryFromDuration,
  error,
  hashTopic,
  sdkErrorMessage,
  STATEMENT_TTL_SECS,
  statements,
  success,
  toHexString,
} from "./shared";

/** Topic of every drafted statement, the default Topic A of the matchAny card. */
const DRAFT_TOPIC = "host-playground:topic-a";

/**
 * A fresh unsigned statement carrying a timestamped payload and one topic.
 *
 * The statement store rejects a statement without topics with the reason
 * `noTopics`, since polkadot-sdk#13904 and smoldot#3475.
 */
async function draftStatement() {
  return {
    proof: undefined,
    decryptionKey: undefined,
    expiry: createExpiryFromDuration(STATEMENT_TTL_SECS),
    channel: undefined,
    topics: [await hashTopic(DRAFT_TOPIC)],
    data: toHexString(new TextEncoder().encode(`Statement: ${Date.now()}`)),
  };
}

/** Preserve the nested host reason; Error.name alone is often just GenericError. */
function statementError(value: unknown) {
  const err = value as {
    name?: string;
    message?: string;
    payload?: unknown;
    cause?: unknown;
  };
  const detailSource = err.payload ?? err.cause ?? value;
  const detail = sdkErrorMessage(detailSource);
  const prefix =
    err.name && err.name !== "Error" && err.name !== detail
      ? `${err.name}: `
      : "";
  return error(`${prefix}${detail}`, value);
}

/** A proof is either signed off-chain or anchored on it. */
function proofSignature(proof: { value: unknown }) {
  const value = proof.value;
  return value && typeof value === "object" && "signature" in value
    ? String(value.signature).slice(0, 20)
    : "onchain";
}

export const statementTests: TestDefinition[] = [
  {
    id: "statement-store-create-proof",
    name: "Create Proof",
    description: "Creates an authorized statement proof via getStatementStore",
    api: "statementStore.createProofAuthorized(statement)",
    category: "statements",
    // Right after an on-chain allocation the proof waits on the new slot.
    timeoutMs: 90_000,
    async run() {
      const statementStore = await statements();

      try {
        const proof = await statementStore.createProofAuthorized(
          await draftStatement(),
        );
        return success(
          `Proof type: ${proof.tag}, sig: ${proofSignature(proof)}...`,
        );
      } catch (e) {
        return statementError(e);
      }
    },
  },
  {
    id: "statement-store-create-proof-authorized",
    name: "Create Proof Authorized",
    description: "Creates a statement store proof via authorized account",
    api: "createProofAuthorized(statement)",
    category: "statements",
    async run() {
      try {
        const result = await createProofAuthorized(await draftStatement());
        if (!result.ok)
          return error(sdkErrorMessage(result.error), result.error);
        const proof = result.value;
        return success(
          `Proof type: ${proof.tag}, sig: ${proofSignature(proof)}...`,
        );
      } catch (err) {
        return statementError(err);
      }
    },
  },
  {
    id: "statement-store-submit",
    name: "Submit Statement",
    description: "Creates a proof then submits the signed statement",
    api: "statementStore.submit(signedStatement)",
    category: "statements",
    async run({ log }) {
      const statementStore = await statements();
      const statement = await draftStatement();

      try {
        log("Creating proof...");
        const proof = await statementStore.createProofAuthorized(statement);
        log(`Proof created: ${proof.tag}`);

        log("Submitting signed statement...");
        await statementStore.submit({ ...statement, proof });
        return success("Statement submitted successfully");
      } catch (e) {
        return statementError(e);
      }
    },
  },
  {
    id: "statement-store-subscribe-match-all",
    name: "Subscribe Statements",
    description: "Subscribes to statement store topics (5s)",
    api: "statementStore.subscribe(filter, callback)",
    category: "statements",
    async run() {
      const statementStore = await statements();

      return new Promise((resolve) => {
        const received: unknown[] = [];
        const subscription = statementStore.subscribe(
          { matchAll: [] },
          (page) => {
            received.push(...page.statements);
          },
        );

        setTimeout(() => {
          subscription.unsubscribe();
          resolve(
            success(
              `Received ${received.length} statements in 5s`,
              received.slice(-5),
            ),
          );
        }, 5000);
      });
    },
  },
  {
    id: "statement-store-subscribe-match-any",
    name: "Subscribe Statements (matchAny)",
    description:
      "Subscribes to statement store using a matchAny topic filter (5s)",
    api: "statementStore.subscribe({ matchAny: [topic1, topic2] }, callback)",
    args: [
      {
        name: "topicA",
        label: "Topic A",
        defaultValue: "host-playground:topic-a",
      },
      {
        name: "topicB",
        label: "Topic B",
        defaultValue: "host-playground:topic-b",
      },
    ],
    category: "statements",
    async run({ args }) {
      const statementStore = await statements();
      const topicA = await hashTopic(args.topicA);
      const topicB = await hashTopic(args.topicB);

      return new Promise((resolve) => {
        const received: unknown[] = [];
        const subscription = statementStore.subscribe(
          { matchAny: [topicA, topicB] },
          (page) => {
            received.push(...page.statements);
          },
        );

        setTimeout(() => {
          subscription.unsubscribe();
          resolve(
            success(
              `Received ${received.length} statements in 5s (matchAny)`,
              received.slice(-5),
            ),
          );
        }, 5000);
      });
    },
  },
];
