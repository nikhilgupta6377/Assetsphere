import { AssetStatusDashboard } from "../components/AssetStatusDashboard.jsx";

export default function InUse({ onNavigate }) {
  return (
    <AssetStatusDashboard
      status="Assigned"
      title="Assets In Use"
      description="Assigned hardware grouped by category."
      onNavigate={onNavigate}
    />
  );
}
