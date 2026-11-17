
import { useEffect, useMemo, useState } from "react";
import { PackageCheck, Search, RefreshCw, Laptop } from "lucide-react";
import { api } from "../services/api.js";
import { useAuth } from "../contexts/AuthContext.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";

export default function InStock({ onNavigate }) {
  const { selectedPlant } = useAuth();

  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadAssets = async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        status: "Available",
        page: "1",
        limit: "100",
        sort_by: "model",
        sort_order: "ASC"
      };

      if (selectedPlant !== "all") {
        params.plant_id = selectedPlant;
      }

      const response = await api.getAssets(params);
      setAssets(response.assets || []);
    } catch (err) {
      console.error("Failed to load available assets:", err);
      setError(err.message || "Unable to load available assets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssets();
  }, [selectedPlant]);

  const filteredAssets = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return assets;

    return assets.filter((asset) =>
      [
        asset.asset_number,
        asset.name,
        asset.brand,
        asset.model,
        asset.serial_number,
        asset.location_name
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [assets, search]);

  const groupedAssets = useMemo(() => {
    return filteredAssets.reduce((groups, asset) => {
      const modelName = [asset.brand, asset.model]
        .filter(Boolean)
        .join(" ") || "Model not specified";

      if (!groups[modelName]) {
        groups[modelName] = [];
      }

      groups[modelName].push(asset);
      return groups;
    }, {});
  }, [filteredAssets]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Available In Stock
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Available hardware grouped by brand and model.
          </p>
        </div>

        <button
          onClick={loadAssets}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg bg-white hover:bg-slate-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Available Assets</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {assets.length}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Different Models</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {Object.keys(groupedAssets).length}
          </p>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search asset number, name, brand, model or serial number..."
          className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Loading available assets...
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <PackageCheck className="w-9 h-9 text-slate-300 mx-auto mb-3" />
          <p className="font-semibold text-slate-700">
            No available assets found
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Register an asset or adjust your search.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedAssets).map(([modelName, modelAssets]) => (
            <section
              key={modelName}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 p-4 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 rounded-lg">
                    <Laptop className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {modelName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Available model inventory
                    </p>
                  </div>
                </div>

                <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {modelAssets.length} Available
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-500 bg-white border-b border-slate-100">
                      <th className="p-3">Asset ID</th>
                      <th className="p-3">Asset Name</th>
                      <th className="p-3">Serial Number</th>
                      <th className="p-3">Location</th>
                      <th className="p-3">Condition</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {modelAssets.map((asset) => (
                      <tr
                        key={asset.id}
                        onClick={() => onNavigate(`/inventory/${asset.id}`)}
                        className="hover:bg-slate-50 cursor-pointer"
                      >
                        <td className="p-3 font-mono font-semibold text-indigo-600">
                          {asset.asset_number}
                        </td>
                        <td className="p-3 font-medium text-slate-800">
                          {asset.name}
                        </td>
                        <td className="p-3 font-mono text-slate-500">
                          {asset.serial_number || "—"}
                        </td>
                        <td className="p-3 text-slate-600">
                          {asset.location_name || asset.location || "—"}
                        </td>
                        <td className="p-3 text-slate-600">
                          {asset.condition || "—"}
                        </td>
                        <td className="p-3">
                          <StatusBadge status={asset.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
