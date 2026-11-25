import { AdvisorPortal } from "../portals/staff-portals";
import { PortalLayout } from "../portals/ui";
export default function AdvisorPage() {
  return (
    <PortalLayout title="Dashboard Dosen Wali">
      <AdvisorPortal />
    </PortalLayout>
  );
}
