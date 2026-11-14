import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { Plus, Building, Search, Server } from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
const Locations = () => {
  const { user, selectedPlant } = useAuth();
  const [locations, setLocations] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [plantId, setPlantId] = useState("");
  const [building, setBuilding] = useState("");
  const [floor, setFloor] = useState("");
  const [room, setRoom] = useState("");
  const [rack, setRack] = useState("");
  const [isStore, setIsStore] = useState(false);
  const [description, setDescription] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const [lRes, pRes] = await Promise.all([
        api.getLocations(selectedPlant !== "all" ? selectedPlant : void 0),
        api.getPlants()
      ]);
      setLocations(lRes.locations || []);
      setPlants(pRes.plants || []);
      if (pRes.plants?.length > 0) setPlantId(pRes.plants[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [selectedPlant]);
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!plantId || !building || !floor || !room) return;
    setActionLoading(true);
    try {
      await api.createLocation({
        plant_id: plantId,
        building,
        floor,
        room,
        rack: rack || null,
        is_store: isStore,
        description
      });
      setShowModal(false);
      setBuilding("");
      setFloor("");
      setRoom("");
      setRack("");
      loadData();
    } catch (err) {
      alert(err.message || "Failed to create location");
    } finally {
      setActionLoading(false);
    }
  };
  const filtered = locations.filter((loc) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return loc.building.toLowerCase().includes(q) || loc.room.toLowerCase().includes(q) || loc.plant_name?.toLowerCase().includes(q) || loc.rack?.toLowerCase().includes(q);
  });
  const canManage = user?.role === "Super Admin" || user?.role === "IT Administrator";
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Physical Facility Locations & Stores" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Hierarchical mapping across manufacturing plants, buildings, floors, server racks, and hardware store bins." })
      ] }),
      canManage && /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => setShowModal(true),
          className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs cursor-pointer",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ jsx("span", { children: "Add Location" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-3 text-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "relative w-72", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search building, room, or rack...",
            className: "w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "text-slate-500", children: [
        "Showing ",
        /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: filtered.length }),
        " physical spaces"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: filtered.map((loc) => /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 transition-colors", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-xs font-bold text-slate-900 block", children: loc.room }),
          /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500", children: [
            loc.building,
            " \xB7 ",
            loc.floor
          ] })
        ] }),
        loc.is_store === 1 && /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200", children: "Store / Depot" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600", children: [
        /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1", children: [
          /* @__PURE__ */ jsx(Building, { className: "w-3.5 h-3.5 text-slate-400" }),
          /* @__PURE__ */ jsx("span", { children: loc.plant_name })
        ] }),
        loc.rack && /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1 font-mono text-[11px] bg-slate-50 px-2 py-0.5 rounded border border-slate-200", children: [
          /* @__PURE__ */ jsx(Server, { className: "w-3 h-3 text-indigo-500" }),
          /* @__PURE__ */ jsx("span", { children: loc.rack })
        ] })
      ] }),
      loc.description && /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-400 mt-2 line-clamp-1", children: loc.description })
    ] }, loc.id)) }),
    showModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Add Facility Location" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Register a room, bay, or network server rack." }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreate, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Plant *" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              required: true,
              value: plantId,
              onChange: (e) => setPlantId(e.target.value),
              className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
              children: plants.map((p) => /* @__PURE__ */ jsx("option", { value: p.id, children: p.name }, p.id))
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Building *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: building,
              onChange: (e) => setBuilding(e.target.value),
              placeholder: "e.g. Building A / Shop Floor 2",
              className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Floor *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: floor,
                onChange: (e) => setFloor(e.target.value),
                placeholder: "e.g. 1st Floor",
                className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Room / Bay *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: room,
                onChange: (e) => setRoom(e.target.value),
                placeholder: "e.g. Server Room B102",
                className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Rack / Bin (Optional)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: rack,
              onChange: (e) => setRack(e.target.value),
              placeholder: "e.g. Rack DC-02 / Bin S-12",
              className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 cursor-pointer pt-1", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "checkbox",
              checked: isStore,
              onChange: (e) => setIsStore(e.target.checked),
              className: "w-4 h-4 text-indigo-600 rounded"
            }
          ),
          /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-700", children: "Designate as IT Hardware Store / Warehouse" })
        ] }) }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowModal(false),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: "px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs",
              children: "Save Location"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Locations
};
