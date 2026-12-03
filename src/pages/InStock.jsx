import { AssetStatusDashboard } from "../components/AssetStatusDashboard.jsx";

export default function InStock({ onNavigate }) {
  return (
    <AssetStatusDashboard
      status="Available"
      title="Available Stock"
      description="Available hardware grouped by category."
      onNavigate={onNavigate}
    />
  );
}
