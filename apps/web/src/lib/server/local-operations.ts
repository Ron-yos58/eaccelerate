import type { PGlite } from "@electric-sql/pglite";
import { localAccess, withFixtureIdentity } from "./local-database";
import type { OperationsGateway } from "./operations";

type LocalArtifacts = {
  documents: Map<string, Blob>;
  deliveries: Map<string, { to: string; subject: string; text: string }>;
};
const runtime = globalThis as typeof globalThis & {
  eacLocalArtifacts?: WeakMap<PGlite, LocalArtifacts>;
};

export function localArtifacts(db: PGlite) {
  const cache = (runtime.eacLocalArtifacts ??= new WeakMap());
  let artifacts = cache.get(db);
  if (!artifacts) {
    artifacts = { documents: new Map(), deliveries: new Map() };
    cache.set(db, artifacts);
  }
  return artifacts;
}

export function localOperations(db: PGlite, authId: string): OperationsGateway {
  const artifacts = localArtifacts(db);
  return {
    access: localAccess(db, authId),
    rpc: (name, parameters) =>
      withFixtureIdentity(db, authId, async (tx) => {
        const entries = Object.entries(parameters);
        if (
          ![name, ...Object.keys(parameters)].every((key) =>
            /^[a-z_]+$/.test(key),
          )
        )
          throw new Error("Invalid RPC identifier");
        const placeholders = entries
          .map(([key], index) => `${key} => $${index + 1}`)
          .join(", ");
        const args = entries.map(([, value]) =>
          value !== null && typeof value === "object"
            ? JSON.stringify(value)
            : value,
        );
        const result = await tx.query<{ result: unknown }>(
          `select public.${name}(${placeholders}) as result`,
          args,
        );
        return result.rows[0].result;
      }),
    async download(key) {
      return artifacts.documents.get(key) ?? null;
    },
    worker: () => ({
      async claim(programme) {
        const { rows } = await db.query<{
          result: Awaited<
            ReturnType<ReturnType<OperationsGateway["worker"]>["claim"]>
          >;
        }>("select public.claim_eac_work($1, true) as result", [programme]);
        return rows[0].result;
      },
      async finish(item, error) {
        const { rows } = await db.query<{ result: boolean }>(
          "select public.finish_eac_work($1, $2, $3) as result",
          [item.id, item.lease_id, error],
        );
        return rows[0].result;
      },
      async archive(key, bytes) {
        if (!artifacts.documents.has(key))
          artifacts.documents.set(key, new Blob([Uint8Array.from(bytes)]));
      },
      async mail(key, message) {
        if (!artifacts.deliveries.has(key))
          artifacts.deliveries.set(key, message);
      },
    }),
  };
}
