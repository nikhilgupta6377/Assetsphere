
import { useEffect, useMemo, useState } from "react";
import { Package, Search, RefreshCw, MapPin, Laptop } from "lucide-react";
import { api } from "../services/api.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function InUse({ onNavigate }) {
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
        status: "Assigned",
        page: "1",
        limit: "200",
        sort_by: "asset_number",
        sort_order: "ASC"
      };

      if (selectedPlant !== "all") {
        params.plant_id = selectedPlant;
      }

      const response = await api.getAssets(params);
      setAssets(response.assets || []);
    } catch (err) {
      console.error("Failed to load assigned assets:", err);
      setError(err.message || "Unable to load assigned assets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssets();
  }, [selectedPlant]);

  const getLocation = (asset) => {
    return [
      asset.location_building,
      asset.location_floor,
      asset.location_room,
      asset.location_rack
    ].filter(Boolean).join(" / ") || "Location not specified";
  };

  const filteredAssets = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return assets;

    return assets.filter((asset) =>
      [
        asset.asset_number,
        asset.name,
        asset.brand,
        asset.model,
        asset.assigned_employee_name,
        asset.plant_name,
        getLocation(asset)
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [assets, search]);

  const groupedAssets = useMemo(() => {
    return filteredAssets.reduce((groups, asset) => {
      const location = getLocation(asset);

      if (!groups[location]) {
        groups[location] = [];
      }

      groups[location].push(asset);
      return groups;
    }, {});
  }, [filteredAssets]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Assets In Use
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Assigned assets grouped by their physical location.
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
          <p className="text-xs text-slate-500">Assets In Use</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {assets.length}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Locations</p>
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
          placeholder="Search asset, employee or location..."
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
          Loading assigned assets...
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Package className="w-9 h-9 text-slate-300 mx-auto mb-3" />
          <p className="font-semibold text-slate-700">
            No assigned assets found
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Assets assigned to employees will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedAssets).map(([location, locationAssets]) => (
            <section
              key={location}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 p-4 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 rounded-lg">
                    <MapPin className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {location}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Assigned assets at this location
                    </p>
                  </div>
                </div>

                <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {locationAssets.length} Assets
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-500 bg-white border-b border-slate-100">
                      <th className="p-3">Asset ID</th>
                      <th className="p-3">Asset Name</th>
                      <th className="p-3">Plant</th>
                      <th className="p-3">Location</th>
                      <th className="p-3">Assigned To</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {locationAssets.map((asset) => (
                      <tr
                        key={asset.id}
                        onClick={() => onNavigate(`/inventory/${asset.id}`)}
                        className="hover:bg-slate-50 cursor-pointer"
                      >
                        <td className="p-3 font-mono font-semibold text-indigo-600">
                          {asset.asset_number}
                        </td>
                        <td className="p-3 font-medium text-slate-800">
                          <div className="flex items-center gap-2">
                            <Laptop className="w-4 h-4 text-slate-400" />
                            {asset.name}
                          </div>
                        </td>
                        <td className="p-3 text-slate-600">
                          {asset.plant_name || "—"}
                        </td>
                        <td className="p-3 text-slate-600">
                          {getLocation(asset)}
                        </td>
                        <td className="p-3 font-medium text-slate-700">
                          {asset.assigned_employee_name || "Unassigned"}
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
