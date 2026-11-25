import { DocumentsPortal } from "../portals/staff-portals";
import { PortalLayout } from "../portals/ui";
export default function DocumentsPage() {
  return (
    <PortalLayout title="Dokumen EAC">
      <DocumentsPortal />
    </PortalLayout>
  );
}
