import { AdminPortal } from "../portals/admin-portal";
import { PortalLayout } from "../portals/ui";

export default function AdminPage() {
  return (
    <PortalLayout title="Admin Program Studi">
      <AdminPortal />
    </PortalLayout>
  );
}
