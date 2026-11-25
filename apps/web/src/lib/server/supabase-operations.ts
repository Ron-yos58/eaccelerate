import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "./env";
import type { EacWorker } from "./eac-worker";
import type { OperationsGateway } from "./operations";
import { supabaseAccess, type RouteClient } from "./supabase-access";

function serviceClient() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } =
    getServerEnv();
  if (!url || !key) throw new Error("Service credentials unavailable");
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function supabaseWorker(): EacWorker {
  const client = serviceClient();
  const archive = client.storage.from("official-documents");
  const { EAC_MAIL_API_KEY: mailKey, EAC_MAIL_FROM: from } = getServerEnv();
  return {
    async claim(programme) {
      const { data, error } = await client.rpc("claim_eac_work", {
        p_programme: programme,
        p_can_mail: Boolean(mailKey && from),
      });
      if (error) throw error;
      return data;
    },
    async finish(item, errorCode) {
      const { data, error } = await client.rpc("finish_eac_work", {
        p_id: item.id,
        p_lease: item.lease_id,
        p_error: errorCode,
      });
      if (error) throw error;
      return data;
    },
    async archive(key, pdf) {
      const { error } = await archive.upload(
        key,
        new Blob([Uint8Array.from(pdf)]),
        {
          contentType: "application/pdf",
          upsert: false,
        },
      );
      if (!error) return;
      const existing = await archive.download(key);
      if (
        existing.error ||
        !existing.data ||
        (await existing.data.slice(0, 5).text()) !== "%PDF-"
      )
        throw error;
    },
    async mail(key, message) {
      if (!mailKey || !from) throw new Error("Mail adapter disabled");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(15_000),
        headers: {
          Authorization: `Bearer ${mailKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": key,
        },
        body: JSON.stringify({ ...message, to: [message.to], from }),
      });
      if (!response.ok) throw new Error("Mail delivery failed");
    },
  };
}

export function supabaseOperations(client: RouteClient): OperationsGateway {
  return {
    access: supabaseAccess(client),
    async rpc(name, parameters) {
      const { data, error } = await client.rpc(name, parameters);
      if (error) throw error;
      return data;
    },
    async download(key) {
      const { data, error } = await serviceClient()
        .storage.from("official-documents")
        .download(key);
      if (error) throw error;
      return data;
    },
    worker: supabaseWorker,
  };
}
