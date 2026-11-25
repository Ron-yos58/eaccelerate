import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "./env";
import { supabaseAccess, type RouteClient } from "./supabase-access";
import type { StudentWorkflow } from "./student-workflow";

export function supabaseStudentWorkflow(client: RouteClient): StudentWorkflow {
  const storage = () => {
    const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } =
      getServerEnv();
    if (!url || !key) throw new Error("storage_unavailable");
    return createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }).storage.from("evidence");
  };
  return {
    access: supabaseAccess(client),
    async portal() {
      const { data, error } = await client.rpc("student_portal");
      if (error) throw error;
      return data;
    },
    async command(action, id, data) {
      const { data: saved, error } = await client.rpc(
        "student_submission_command",
        {
          p_action: action,
          p_submission_id: id,
          p_data: data,
        },
      );
      if (error) throw error;
      return saved;
    },
    async evidence(id, evidenceId) {
      const { data, error } = await client.rpc("student_evidence_location", {
        p_submission_id: id,
        p_evidence_id: evidenceId,
      });
      if (error) throw error;
      return data;
    },
    files: {
      async upload(key, file) {
        const { error } = await storage().upload(key, file, {
          contentType: file.type,
          upsert: false,
        });
        if (error) throw error;
      },
      async download(key) {
        const { data, error } = await storage().download(key);
        if (error) throw error;
        return data;
      },
      async discard(key) {
        const { error } = await storage().remove([key]);
        if (error) throw error;
      },
    },
  };
}
