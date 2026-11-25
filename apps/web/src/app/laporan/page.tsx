import { ReportPortal } from "../portals/staff-portals";
import { PortalLayout } from "../portals/ui";
export default function ReportPage() {
  return (
    <PortalLayout title="Laporan semester">
      <ReportPortal />
    </PortalLayout>
  );
}
