import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRightLeft, Columns3, Package, Plus, Printer, RefreshCw, Trash2, UserPlus, X } from "lucide-react";
import QRCode from "qrcode";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
import { HardwareCategoryCreateModal } from "./HardwareCategoryCreateModal.jsx";
import { TechnicalSpecificationInputFields } from "./TechnicalSpecificationFields.jsx";
import TechnicalSpecificationQuickAddModal from "./TechnicalSpecificationQuickAddModal.jsx";
import { QrOnlyPrintModal } from "./QrOnlyPrintModal.jsx";
import { createAssetQrPayload } from "../utils/assetQr.js";

const AssetStatusDashboard = ({ status, title, description, onNavigate }) => {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedLocationId, setSelectedLocationId] = useState("");
  const [locations, setLocations] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [dashboardAssets, setDashboardAssets] = useState([]);
  const [assetsToMove, setAssetsToMove] = useState([]);
  const [availableAssets, setAvailableAssets] = useState([]);
  const [loadingAvailableAssets, setLoadingAvailableAssets] = useState(false);
  const [dashboardAssetTotal, setDashboardAssetTotal] = useState(0);
  const [loadingDashboardAssets, setLoadingDashboardAssets] = useState(false);
  const [movingAssetId, setMovingAssetId] = useState("");
  const [error, setError] = useState("");
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [showAssignAssetModal, setShowAssignAssetModal] = useState(false);
  const [showColumnModal, setShowColumnModal] = useState(false);
  const [technicalFields, setTechnicalFields] = useState([]);
  const [generatedAssetNumber, setGeneratedAssetNumber] = useState("");
  const [assetNumberNotice, setAssetNumberNotice] = useState("");
  const [assetMode, setAssetMode] = useState("single");
  const [bulkQuantity, setBulkQuantity] = useState(2);
  const [assetForm, setAssetForm] = useState({
    name: "",
    brand: "",
    model: "",
    serial_number: "",
    condition: "New",
    purchase_date: new Date().toISOString().slice(0, 10),
    purchase_cost: "",
    description: ""
  });
  const [specificationValues, setSpecificationValues] = useState({});
  const [assetSaving, setAssetSaving] = useState(false);
  const [assetFormError, setAssetFormError] = useState("");
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [loadingAssetDetail, setLoadingAssetDetail] = useState(false);
  const [assetDetailError, setAssetDetailError] = useState("");
  const [assetQr, setAssetQr] = useState("");
  const [assetQrError, setAssetQrError] = useState("");
  const [showPrintLabel, setShowPrintLabel] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assignLocations, setAssignLocations] = useState([]);
  const [assignEmployeeCode, setAssignEmployeeCode] = useState("");
  const [assignLocationId, setAssignLocationId] = useState("");
  const [assigningAsset, setAssigningAsset] = useState(false);
  const [assignmentError, setAssignmentError] = useState("");
  const [assignmentNotice, setAssignmentNotice] = useState("");
  const [assignAssetLookup, setAssignAssetLookup] = useState("");
  const [assignLookupAsset, setAssignLookupAsset] = useState(null);
  const [loadingAssignAsset, setLoadingAssignAsset] = useState(false);
  const [assignAssetLookupError, setAssignAssetLookupError] = useState("");
  const [loadingAssignmentOptions, setLoadingAssignmentOptions] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [moveAssetLookup, setMoveAssetLookup] = useState("");
  const [moveLookupAsset, setMoveLookupAsset] = useState(null);
  const [loadingMoveAsset, setLoadingMoveAsset] = useState(false);
  const [moveAssetLookupError, setMoveAssetLookupError] = useState("");
  const [moveLocations, setMoveLocations] = useState([]);
  const [moveLocationId, setMoveLocationId] = useState("");
  const [loadingMoveLocations, setLoadingMoveLocations] = useState(false);
  const [moveEmployeeCode, setMoveEmployeeCode] = useState("");
  const [moveEmployeeName, setMoveEmployeeName] = useState("");
  const [moveError, setMoveError] = useState("");
  const [savingMove, setSavingMove] = useState(false);
  const [returningAssetId, setReturningAssetId] = useState("");
  const [showAddLocationDetail, setShowAddLocationDetail] = useState(false);
  const [newLocationDetail, setNewLocationDetail] = useState("");
  const [savingLocationDetail, setSavingLocationDetail] = useState(false);
  const [locationName, setLocationName] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingLocationId, setDeletingLocationId] = useState("");
  const [deletingColumnId, setDeletingColumnId] = useState("");

  const canManage = user?.role === "Admin" || user?.role === "IT Manager";
  const canManageColumns = user?.role === "Admin";
  const canManageLocations = user?.role === "Admin";
  const isValidEmployeeCode = /^\d{6}$/.test(assignEmployeeCode);
  const isValidMoveEmployeeCode = /^\d{6}$/.test(moveEmployeeCode);
  const selectedLocation = useMemo(
    () => locations.find((location) => location.id === selectedLocationId) || null,
    [locations, selectedLocationId]
  );
  const loadCategories = async () => {
    setLoadingCategories(true);
    setError("");
    try {
      const response = await api.getCategories();
      setCategories(response.categories || []);
    } catch (loadError) {
      console.error("Failed to load asset dashboard categories:", loadError);
      setError(loadError.message || "Unable to load asset categories.");
    } finally {
      setLoadingCategories(false);
    }
  };
  const loadLocations = async (categoryId) => {
    setLoadingLocations(true);
    setError("");
    try {
      const response = await api.getAssetDashboardLocations(categoryId, status);
      setLocations(response.locations || []);
    } catch (loadError) {
      console.error("Failed to load dashboard locations:", loadError);
      setError(loadError.message || "Unable to load dashboard locations.");
    } finally {
      setLoadingLocations(false);
    }
  };
  const loadDashboardAssets = async (categoryId, locationId) => {
    setLoadingDashboardAssets(true);
    setError("");
    try {
      const response = await api.getDashboardLocationAssets(locationId);
      const locationAssets = response.assets || [];
      setDashboardAssets(locationAssets);
      setAssetsToMove(response.movable_assets || []);
      setDashboardAssetTotal(locationAssets.length);
    } catch (loadError) {
      console.error("Failed to load location dashboard assets:", loadError);
      setError(loadError.message || "Unable to load dashboard assets.");
    } finally {
      setLoadingDashboardAssets(false);
    }
  };
  const loadAvailableAssets = async (categoryId) => {
    setLoadingAvailableAssets(true);
    setError("");
    try {
      const params = {
        category_id: categoryId,
        status: "Available",
        page: 1,
        limit: 200,
        sort_by: "asset_number",
        sort_order: "ASC"
      };
      const response = await api.getAssets(params);
      const assets = response.assets || [];
      const totalPages = response.pagination?.totalPages || 1;
      for (let page = 2; page <= totalPages; page += 1) {
        const pageResponse = await api.getAssets({ ...params, page });
        assets.push(...(pageResponse.assets || []));
      }
      setAvailableAssets(assets);
    } catch (loadError) {
      console.error("Failed to load available category assets:", loadError);
      setError(loadError.message || "Unable to load available assets.");
    } finally {
      setLoadingAvailableAssets(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    let active = true;
    if (!selectedCategory) {
      setTechnicalFields([]);
      return () => { active = false; };
    }
    api.getTechnicalSpecificationFields(selectedCategory.id)
      .then((fields) => {
        if (active) setTechnicalFields(fields);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load asset columns.");
      });
    return () => { active = false; };
  }, [selectedCategory?.id]);

  useEffect(() => {
    if (selectedCategory && status === "Available") {
      setLocations([]);
      setSelectedLocationId("");
      loadAvailableAssets(selectedCategory.id);
    } else if (selectedCategory) {
      loadLocations(selectedCategory.id);
      setAvailableAssets([]);
    }
    else {
      setLocations([]);
      setSelectedLocationId("");
      setDashboardAssets([]);
      setAssetsToMove([]);
      setAvailableAssets([]);
      setDashboardAssetTotal(0);
    }
  }, [selectedCategory?.id, status]);

  useEffect(() => {
    if (status === "Assigned" && selectedCategory && selectedLocationId) {
      loadDashboardAssets(selectedCategory.id, selectedLocationId);
    }
    else if (status === "Assigned") {
      setDashboardAssets([]);
      setAssetsToMove([]);
      setDashboardAssetTotal(0);
    }
  }, [selectedCategory?.id, selectedLocationId, status]);

  const handleCreateLocation = async (event) => {
    event.preventDefault();
    if (!selectedCategory) return;
    setSaving(true);
    setFormError("");
    try {
      await api.createAssetDashboardLocation({
        category_id: selectedCategory.id,
        status,
        name: locationName.trim()
      });
      setLocationName("");
      setShowLocationModal(false);
      await loadLocations(selectedCategory.id);
    } catch (saveError) {
      console.error("Failed to create dashboard location:", saveError);
      setFormError(saveError.message || "Unable to create dashboard location.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLocation = async (location) => {
    if (!window.confirm(`Delete location "${location.name}"?`)) return;
    setDeletingLocationId(location.id);
    setError("");
    try {
      await api.deleteAssetDashboardLocation(location.id);
      await loadLocations(selectedCategory.id);
    } catch (deleteError) {
      console.error("Failed to delete dashboard location:", deleteError);
      setError(deleteError.message || "Unable to delete dashboard location.");
    } finally {
      setDeletingLocationId("");
    }
  };

  const handleDeleteColumn = async (field, formType) => {
    if (!canManageColumns || !selectedCategory) return;
    if (!window.confirm(`Delete the "${field.label}" column? Existing asset values will be retained.`)) return;

    setDeletingColumnId(field.id);
    const setFormError = formType === "asset" ? setAssetFormError : setAssignmentError;
    setFormError("");
    try {
      await api.deleteTechnicalSpecificationField(field.id, selectedCategory.id);
      setTechnicalFields((current) => current.map((item) =>
        item.id === field.id ? { ...item, is_enabled: false, is_deleted: true } : item
      ));
      setSpecificationValues((current) => {
        const nextValues = { ...current };
        delete nextValues[field.field_key];
        return nextValues;
      });
    } catch (deleteError) {
      console.error("Failed to delete asset column:", deleteError);
      setFormError(deleteError.message || "Unable to delete this column.");
    } finally {
      setDeletingColumnId("");
    }
  };

  const handleMoveAsset = async (assetId) => {
    if (!selectedLocationId) return;
    setMovingAssetId(assetId);
    setError("");
    try {
      await api.moveAssetToDashboardLocation(assetId, selectedLocationId);
      await Promise.all([
        loadDashboardAssets(selectedCategory.id, selectedLocationId),
        loadLocations(selectedCategory.id)
      ]);
    } catch (moveError) {
      console.error("Failed to move asset to dashboard location:", moveError);
      setError(moveError.message || "Unable to move asset to this location.");
    } finally {
      setMovingAssetId("");
    }
  };

  const openMoveModal = async () => {
    if (!selectedCategory) return;
    setShowMoveModal(true);
    setMoveAssetLookup("");
    setMoveLookupAsset(null);
    setMoveAssetLookupError("");
    setMoveEmployeeCode("");
    setMoveEmployeeName("");
    setMoveError("");
    setMoveLocations([]);
    setMoveLocationId("");
    setLoadingMoveLocations(true);
    try {
      const response = await api.getAssetDashboardLocations(selectedCategory.id, "Assigned");
      const assignedLocations = response.locations || [];
      setMoveLocations(assignedLocations);
      setMoveLocationId(
        assignedLocations.some((location) => location.id === selectedLocationId)
          ? selectedLocationId
          : assignedLocations[0]?.id || ""
      );
    } catch (loadError) {
      setMoveError(loadError.message || "Unable to load destination locations.");
    } finally {
      setLoadingMoveLocations(false);
    }
  };

  const handleReassignAsset = async (event) => {
    event.preventDefault();
    if (!moveLookupAsset || !selectedCategory || !moveLocationId) return;
    if (moveLookupAsset.status !== "Assigned" || moveLookupAsset.category_id !== selectedCategory.id) {
      setMoveError("Enter an asset currently in use in this category.");
      return;
    }
    if (!isValidMoveEmployeeCode) {
      setMoveError("Employee ID must be exactly 6 digits.");
      return;
    }
    if (!moveEmployeeName.trim()) {
      setMoveError("Enter the new employee's name.");
      return;
    }

    setSavingMove(true);
    setMoveError("");
    try {
      const result = await api.reassignAsset(moveLookupAsset.id, {
        employee_id: moveEmployeeCode,
        employee_name: moveEmployeeName.trim(),
        dashboard_location_id: moveLocationId,
        handover_remarks: `Moved from ${moveLookupAsset.assigned_employee_name || "current employee"} to ${moveEmployeeName.trim()}`
      });
      setShowMoveModal(false);
      const notice = `${moveLookupAsset.asset_number} moved to ${result.employee_name} in ${moveLocations.find((location) => location.id === moveLocationId)?.name || "Assets In Use"}.`;
      setAssignmentNotice(result.warnings?.length ? `${notice} ${result.warnings.join(" ")}` : notice);
      await Promise.all([
        loadDashboardAssets(selectedCategory.id, selectedLocationId),
        loadLocations(selectedCategory.id),
        loadCategories()
      ]);
    } catch (moveError) {
      setMoveError(moveError.message || "Unable to move this asset.");
    } finally {
      setSavingMove(false);
    }
  };

  const handleReturnToStock = async (asset) => {
    if (!selectedCategory || returningAssetId) return;
    setReturningAssetId(asset.id);
    setError("");
    setAssignmentNotice("");
    let returnWarnings = [];
    try {
      const assignmentResponse = await api.getAssignments({ asset_id: asset.id, status: "Active" });
      const activeAssignments = assignmentResponse.assignments || [];
      if (activeAssignments.length !== 1) {
        throw new Error("This asset must have exactly one active assignment before it can be returned.");
      }

      const result = await api.returnAssignment(activeAssignments[0].id, {
        return_condition: "Good",
        return_remarks: "Returned to Available Stock."
      });
      returnWarnings = result.warnings || [];
    } catch (saveError) {
      setError(saveError.message || "Unable to return this asset to Available Stock.");
      setReturningAssetId("");
      return;
    }

    const notice = `${asset.asset_number} returned to Available Stock under ${selectedCategory.name}.`;
    setAssignmentNotice(returnWarnings.length ? `${notice} ${returnWarnings.join(" ")}` : notice);
    await Promise.all([
      loadDashboardAssets(selectedCategory.id, selectedLocationId),
      loadLocations(selectedCategory.id),
      loadCategories()
    ]);
    setReturningAssetId("");
  };

  const openAddAsset = async () => {
    setAssetFormError("");
    setAssetNumberNotice("");
    setAssetMode("single");
    setBulkQuantity(2);
    setSpecificationValues({});
    setAssetForm({
      name: "",
      brand: "",
      model: "",
      serial_number: "",
      condition: "New",
      purchase_date: new Date().toISOString().slice(0, 10),
      purchase_cost: "",
      description: ""
    });
    try {
      const fields = await api.getTechnicalSpecificationFields(selectedCategory.id);
      setTechnicalFields(fields);
      setShowAssetModal(true);
      setGeneratedAssetNumber("");
      try {
        const nextNumber = await api.getNextAssetNumber(selectedCategory.id, selectedLocation?.id);
        setGeneratedAssetNumber(nextNumber.asset_number);
      } catch (previewError) {
        console.error("Could not preview the next asset number:", previewError);
        setAssetNumberNotice("The asset ID will be generated when you save.");
      }
    } catch (loadError) {
      setError(loadError.message || "Unable to load asset form fields.");
    }
  };

  const handleCreateAssets = async (event) => {
    event.preventDefault();
    if (!selectedCategory || (status !== "Available" && !selectedLocation)) return;
    setAssetSaving(true);
    setAssetFormError("");
    const quantity = assetMode === "bulk" ? Number(bulkQuantity) : 1;
    const specs = Object.fromEntries(
      Object.entries(specificationValues).filter(([, value]) => value !== "")
    );
    const payload = {
      name: assetForm.name.trim(),
      category_id: selectedCategory.id,
      plant_id: "plant-chennai",
      dashboard_location_id: selectedLocation?.id || null,
      brand: assetForm.brand.trim(),
      model: assetForm.model.trim(),
      serial_number: assetMode === "single" ? assetForm.serial_number.trim() || null : null,
      condition: assetForm.condition,
      purchase_date: assetForm.purchase_date || null,
      purchase_cost: assetForm.purchase_cost === "" ? 0 : Number(assetForm.purchase_cost),
      description: assetForm.description.trim() || null,
      custom_specs_json: JSON.stringify(specs)
    };
    let created = 0;
    try {
      for (; created < quantity; created += 1) {
        await api.createAsset(payload);
      }
      setShowAssetModal(false);
      if (status === "Available") {
        await Promise.all([loadAvailableAssets(selectedCategory.id), loadCategories()]);
      } else {
        await Promise.all([
          loadDashboardAssets(selectedCategory.id, selectedLocation.id),
          loadLocations(selectedCategory.id)
        ]);
      }
    } catch (saveError) {
      console.error("Failed to register asset:", saveError);
      setAssetFormError(
        created > 0
          ? `Registered ${created} of ${quantity} assets. ${saveError.message || "The next asset could not be saved."}`
          : saveError.message || "Unable to register asset."
      );
      if (created > 0) {
        if (status === "Available") {
          await Promise.all([loadAvailableAssets(selectedCategory.id), loadCategories()]);
        } else {
          await Promise.all([
            loadDashboardAssets(selectedCategory.id, selectedLocation.id),
            loadLocations(selectedCategory.id)
          ]);
        }
      }
    } finally {
      setAssetSaving(false);
    }
  };

  const openAssetCard = async (assetId) => {
    setLoadingAssetDetail(true);
    setAssetDetailError("");
    setAssignmentError("");
    setAssignmentNotice("");
    setShowAssignForm(false);
    setSelectedAsset(null);
    setAssetQr("");
    try {
      const response = await api.getAsset(assetId);
      setSelectedAsset(response.asset);
    } catch (loadError) {
      setAssetDetailError(loadError.message || "Unable to load asset details.");
    } finally {
      setLoadingAssetDetail(false);
    }
  };

  const openAssignForm = async () => {
    if (!selectedAsset) return;
    setAssignmentError("");
    setAssignmentNotice("");
    setAssignEmployeeCode("");
    try {
      const locationResponse = await api.getAssetDashboardLocations(selectedAsset.category_id, "Assigned");
      const inUseLocations = locationResponse.locations || [];
      setAssignLocations(inUseLocations);
      setAssignLocationId(inUseLocations[0]?.id || "");
      setShowAssignForm(true);
    } catch (loadError) {
      setAssignmentError(loadError.message || "Unable to load assignment options.");
    }
  };

  const openAssignAssetModal = async () => {
    setShowAssignAssetModal(true);
    setAssignAssetLookup("");
    setAssignLookupAsset(null);
    setAssignAssetLookupError("");
    setAssignmentError("");
    setAssignmentNotice("");
    setShowAddLocationDetail(false);
    setNewLocationDetail("");
    setLoadingAssignmentOptions(true);
    setAssignEmployeeCode("");
    try {
      const locationResponse = await api.getAssetDashboardLocations(selectedCategory.id, "Assigned");
      const inUseLocations = locationResponse.locations || [];
      setAssignLocations(inUseLocations);
      setAssignLocationId(inUseLocations[0]?.id || "");
    } catch (loadError) {
      setAssignmentError(loadError.message || "Unable to load assignment options.");
    } finally {
      setLoadingAssignmentOptions(false);
    }
  };

  useEffect(() => {
    const query = assignAssetLookup.trim();
    if (!showAssignAssetModal || !query) {
      setAssignLookupAsset(null);
      setAssignAssetLookupError("");
      setLoadingAssignAsset(false);
      return undefined;
    }

    let active = true;
    const timeoutId = window.setTimeout(async () => {
      setLoadingAssignAsset(true);
      setAssignLookupAsset(null);
      setAssignAssetLookupError("");
      try {
        const response = await api.lookupAsset(query);
        if (active) setAssignLookupAsset(response.asset);
      } catch (lookupError) {
        if (active) setAssignAssetLookupError(lookupError.message || "Asset could not be found.");
      } finally {
        if (active) setLoadingAssignAsset(false);
      }
    }, 450);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [assignAssetLookup, showAssignAssetModal]);

  useEffect(() => {
    const query = moveAssetLookup.trim();
    if (!showMoveModal || !query) {
      setMoveLookupAsset(null);
      setMoveAssetLookupError("");
      setLoadingMoveAsset(false);
      return undefined;
    }

    let active = true;
    const timeoutId = window.setTimeout(async () => {
      setLoadingMoveAsset(true);
      setMoveLookupAsset(null);
      setMoveAssetLookupError("");
      try {
        const response = await api.lookupAsset(query);
        if (active) setMoveLookupAsset(response.asset);
      } catch (lookupError) {
        if (active) setMoveAssetLookupError(lookupError.message || "Asset could not be found.");
      } finally {
        if (active) setLoadingMoveAsset(false);
      }
    }, 450);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [moveAssetLookup, showMoveModal]);

  const handleCreateLocationDetail = async (event) => {
    event.preventDefault();
    if (!selectedCategory) return;
    setSavingLocationDetail(true);
    setAssignmentError("");
    try {
      const createdLocation = await api.createAssetDashboardLocation({
        category_id: selectedCategory.id,
        status: "Assigned",
        name: newLocationDetail.trim()
      });
      const response = await api.getAssetDashboardLocations(selectedCategory.id, "Assigned");
      const locationsForAssignment = response.locations || [];
      setAssignLocations(locationsForAssignment);
      setAssignLocationId(createdLocation.id);
      setNewLocationDetail("");
      setShowAddLocationDetail(false);
    } catch (saveError) {
      setAssignmentError(saveError.message || "Unable to add this location detail.");
    } finally {
      setSavingLocationDetail(false);
    }
  };

  const handleAssignAssetById = async (event) => {
    event.preventDefault();
    if (!assignLookupAsset || !assignLocationId) return;
    if (!isValidEmployeeCode) {
      setAssignmentError("Enter a valid 6-digit employee ID.");
      return;
    }
    if (assignLookupAsset.status !== "Available" || assignLookupAsset.category_id !== selectedCategory.id) {
      setAssignmentError("Only available assets in the selected category can be assigned here.");
      return;
    }

    setAssigningAsset(true);
    setAssignmentError("");
    try {
      const result = await api.createAssignment({
        asset_id: assignLookupAsset.id,
        employee_id: assignEmployeeCode,
        assignment_type: "Permanent",
        handover_remarks: "Assigned from Available Stock",
        dashboard_location_id: assignLocationId
      });
      setShowAssignAssetModal(false);
      const notice = `${assignLookupAsset.asset_number} assigned to ${result.employee_name || `employee ${assignEmployeeCode}`} and moved to Assets In Use.`;
      setAssignmentNotice(result.warnings?.length ? `${notice} ${result.warnings.join(" ")}` : notice);
      setAssignAssetLookup("");
      setAssignLookupAsset(null);
      await Promise.all([loadAvailableAssets(selectedCategory.id), loadCategories()]);
    } catch (assignError) {
      setAssignmentError(assignError.message || "Unable to assign this asset.");
    } finally {
      setAssigningAsset(false);
    }
  };

  const handleAssignAsset = async (event) => {
    event.preventDefault();
    if (!selectedAsset || !assignLocationId) return;
    if (!isValidEmployeeCode) {
      setAssignmentError("Enter a valid 6-digit employee ID.");
      return;
    }
    setAssigningAsset(true);
    setAssignmentError("");
    try {
      const result = await api.createAssignment({
        asset_id: selectedAsset.id,
        employee_id: assignEmployeeCode,
        assignment_type: "Permanent",
        handover_remarks: "Assigned from Available Stock",
        dashboard_location_id: assignLocationId
      });
      setSelectedAsset({
        ...selectedAsset,
        status: "Assigned",
        current_custodian: result.employee_name || assignEmployeeCode
      });
      setShowAssignForm(false);
      const notice = `Assigned to ${result.employee_name || `employee ${assignEmployeeCode}`} and moved to Assets In Use.`;
      setAssignmentNotice(result.warnings?.length ? `${notice} ${result.warnings.join(" ")}` : notice);
      if (status === "Available") {
        await Promise.all([loadAvailableAssets(selectedCategory.id), loadCategories()]);
      } else {
        await Promise.all([
          loadDashboardAssets(selectedCategory.id, selectedLocationId),
          loadLocations(selectedCategory.id),
          loadCategories()
        ]);
      }
    } catch (assignError) {
      setAssignmentError(assignError.message || "Unable to assign this asset.");
    } finally {
      setAssigningAsset(false);
    }
  };

  const handleCategoryCreated = async () => {
    setShowCategoryModal(false);
    await loadCategories();
  };

  const openCategory = (category) => {
    setSelectedLocationId("");
    setSelectedCategory(category);
  };
  const backToCategories = () => {
    setSelectedLocationId("");
    setSelectedCategory(null);
  };
  const backToLocations = () => setSelectedLocationId("");
  const categoryCount = (category) =>
    status === "Available" ? category.available_assets : category.assigned_assets;

  useEffect(() => {
    if (!selectedAsset?.asset_number) return;
    let active = true;
    setAssetQrError("");
    QRCode.toDataURL(createAssetQrPayload(selectedAsset), {
      width: 220,
      margin: 1,
      errorCorrectionLevel: "L",
      color: { dark: "#0f172a", light: "#ffffff" }
    }).then((dataUrl) => {
      if (active) setAssetQr(dataUrl);
    }).catch((qrError) => {
      console.error("Failed to generate asset QR code:", qrError);
      if (active) setAssetQrError("Could not generate the asset QR code.");
    });
    return () => { active = false; };
  }, [selectedAsset]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          {selectedCategory && (
            <button
              type="button"
              onClick={selectedLocation && status !== "Available" ? backToLocations : backToCategories}
              aria-label={selectedLocation && status !== "Available" ? "Back to locations" : "Back to categories"}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold text-slate-900">
              {selectedLocation?.name || selectedCategory?.name || title}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {status === "Available" && selectedCategory
                ? `${title} inventory for ${selectedCategory.name}`
                : selectedLocation
                ? `${selectedCategory.name} · ${title} inventory`
                : selectedCategory
                  ? `${title} locations for ${selectedCategory.name}`
                  : description}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {selectedCategory && status === "Available" && (
            <>
              {canManage && (
                <>
                  <button
                    type="button"
                    onClick={openAddAsset}
                    className="inline-flex items-center gap-2 rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Asset
                  </button>
                  <button
                    type="button"
                    onClick={openAssignAssetModal}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Assign Asset
                  </button>
                </>
              )}
            </>
          )}
          {selectedLocation && status === "Assigned" && canManage && (
            <button
              type="button"
              onClick={openMoveModal}
              className="inline-flex items-center gap-2 rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Move
            </button>
          )}
          {canManageLocations && selectedCategory && status !== "Available" && !selectedLocation && (
              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setLocationName("");
                  setShowLocationModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                New Location
              </button>
          )}
          {!selectedCategory && canManageLocations && (
            <button
              type="button"
              onClick={() => setShowCategoryModal(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              New Category
            </button>
          )}
          {!selectedCategory && (
            <button
              type="button"
              onClick={loadCategories}
              disabled={loadingCategories}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingCategories ? "animate-spin" : ""}`} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {assignmentNotice && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {assignmentNotice}
        </div>
      )}

      {!selectedCategory && (
        loadingCategories && categories.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading asset categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <Package className="mx-auto mb-3 h-9 w-9 text-slate-300" />
            <p className="font-semibold text-slate-700">No hardware categories found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => openCategory(category)}
                className="group flex min-h-28 items-center justify-between gap-4 rounded-xl border-2 border-indigo-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <span className="text-base font-semibold text-slate-800">{category.name}</span>
                <span className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700">
                  <span className="text-2xl font-extrabold leading-none tabular-nums">
                    {categoryCount(category) ?? 0}
                  </span>
                  <span className="mt-1 text-[10px] font-medium">assets</span>
                </span>
              </button>
            ))}
          </div>
        )
      )}

      {selectedCategory && status === "Available" && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{selectedCategory.name} assets</h2>
              <p className="mt-1 text-xs text-slate-500">Available stock in this category</p>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-center text-indigo-700">
              <div className="text-xl font-extrabold tabular-nums">{availableAssets.length}</div>
              <div className="text-[10px] font-medium">assets</div>
            </div>
          </div>
          {loadingAvailableAssets ? (
            <div className="p-10 text-center text-sm text-slate-500">Loading assets...</div>
          ) : availableAssets.length === 0 ? (
            <p className="m-4 rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm text-slate-500">
              No available assets in this category yet.
            </p>
          ) : (
            <div className="overflow-x-auto p-4">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Asset ID</th>
                    <th className="px-4 py-3">Asset</th>
                    <th className="px-4 py-3">Brand / Model</th>
                    <th className="px-4 py-3">Physical Location</th>
                    <th className="px-4 py-3">Status</th>
                    {technicalFields.filter((field) => field.is_enabled && !field.is_deleted).map((field) => (
                      <th key={field.id} className="px-4 py-3">{field.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {availableAssets.map((asset) => {
                    let specs = {};
                    try {
                      specs = JSON.parse(asset.custom_specs_json || "{}");
                    } catch (parseError) {
                      console.error(`Could not read specifications for ${asset.asset_number}:`, parseError);
                    }
                    return (
                      <tr key={asset.id} className="text-slate-700">
                        <td className="px-4 py-3 font-mono font-semibold">
                          <button
                            type="button"
                            onClick={() => openAssetCard(asset.id)}
                            className="text-indigo-700 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-900"
                          >
                            {asset.asset_number}
                          </button>
                        </td>
                        <td className="px-4 py-3">{asset.name}</td>
                        <td className="px-4 py-3">{[asset.brand, asset.model].filter(Boolean).join(" / ") || "—"}</td>
                        <td className="px-4 py-3">
                          {[
                            asset.location_building,
                            asset.location_floor,
                            asset.location_room,
                            asset.location_rack
                          ].filter(Boolean).join(" · ") || "Not recorded"}
                        </td>
                        <td className="px-4 py-3">{asset.status}</td>
                        {technicalFields.filter((field) => field.is_enabled && !field.is_deleted).map((field) => {
                          const value = specs[field.field_key];
                          return (
                            <td key={field.id} className="px-4 py-3">
                              {typeof value === "boolean" ? (value ? "Yes" : "No") : value ?? "—"}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {selectedCategory && status !== "Available" && !selectedLocation && (
        loadingLocations && locations.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading dashboard locations...
          </div>
        ) : locations.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No locations yet. Add a location to open its inventory dashboard.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {locations.map((location) => (
              <div
                key={location.id}
                className="flex min-h-28 items-center gap-2 rounded-xl border-2 border-indigo-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => setSelectedLocationId(location.id)}
                  className="group flex min-w-0 flex-1 items-center justify-between gap-4 rounded-lg p-2 text-left focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <span className="truncate text-base font-semibold text-slate-800">{location.name}</span>
                  <span className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700">
                    <span className="text-2xl font-extrabold leading-none tabular-nums">{location.asset_count ?? 0}</span>
                    <span className="mt-1 text-[10px] font-medium">assets</span>
                  </span>
                </button>
                {user?.role === "Admin" && (
                  <button
                    type="button"
                    title={`Delete ${location.name}`}
                    aria-label={`Delete ${location.name}`}
                    disabled={deletingLocationId === location.id}
                    onClick={() => handleDeleteLocation(location)}
                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      )}

      {selectedLocation && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{selectedLocation.name}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {selectedCategory.name} · {status === "Available" ? "Available Stock" : "In Use"}
              </p>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-center text-indigo-700">
              <div className="text-xl font-extrabold tabular-nums">{dashboardAssetTotal}</div>
              <div className="text-[10px] font-medium">assets</div>
            </div>
          </div>
          {loadingDashboardAssets ? (
            <div className="p-10 text-center text-sm text-slate-500">Loading assets...</div>
          ) : status === "Assigned" ? (
            <div className="space-y-5 p-4">
              <section>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Assets at this location ({dashboardAssets.length})
                </h3>
                {dashboardAssets.length === 0 ? (
                  <p className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm text-slate-500">
                    No assets are assigned to this location yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-100">
                    <table className={`w-full ${canManage ? "min-w-[850px]" : "min-w-[700px]"} text-left text-xs`}>
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Asset Number</th>
                          <th className="px-4 py-3">Asset</th>
                          <th className="px-4 py-3">Brand / Model</th>
                          <th className="px-4 py-3">Physical Location</th>
                          {canManage && <th className="px-4 py-3">Action</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dashboardAssets.map((asset) => (
                          <tr key={asset.id} className="text-slate-700">
                            <td className="px-4 py-3 font-mono font-semibold">
                              <button
                                type="button"
                                onClick={() => openAssetCard(asset.id)}
                                className="text-indigo-700 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-900"
                              >
                                {asset.asset_number}
                              </button>
                            </td>
                            <td className="px-4 py-3">{asset.name}</td>
                            <td className="px-4 py-3">{[asset.brand, asset.model].filter(Boolean).join(" / ") || "—"}</td>
                            <td className="px-4 py-3">
                              {[
                                asset.location_building,
                                asset.location_floor,
                                asset.location_room,
                                asset.location_rack
                              ].filter(Boolean).join(" · ") || "Not recorded"}
                            </td>
                            {canManage && (
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  disabled={returningAssetId !== ""}
                                  onClick={() => handleReturnToStock(asset)}
                                  className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-800 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {returningAssetId === asset.id ? "Returning..." : "Return to Stock"}
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="space-y-5 p-4">
              <section>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Assets at this location ({dashboardAssets.length})
                </h3>
                {dashboardAssets.length === 0 ? (
                  <p className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm text-slate-500">
                    No assets have been assigned to this location yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-100">
                    <table className="w-full min-w-[700px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Asset ID</th>
                          <th className="px-4 py-3">Asset</th>
                          <th className="px-4 py-3">Brand / Model</th>
                          <th className="px-4 py-3">Physical Location</th>
                          <th className="px-4 py-3">Status</th>
                          {technicalFields.filter((field) => field.is_enabled && !field.is_deleted).map((field) => (
                            <th key={field.id} className="px-4 py-3">{field.label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dashboardAssets.map((asset) => {
                          let specs = {};
                          try {
                            specs = JSON.parse(asset.custom_specs_json || "{}");
                          } catch (parseError) {
                            console.error(`Could not read specifications for ${asset.asset_number}:`, parseError);
                          }
                          return (
                            <tr key={asset.id} className="text-slate-700">
                              <td className="px-4 py-3 font-mono font-semibold">
                                <button
                                  type="button"
                                  onClick={() => openAssetCard(asset.id)}
                                  className="text-indigo-700 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-900"
                                >
                                  {asset.asset_number}
                                </button>
                              </td>
                              <td className="px-4 py-3">{asset.name}</td>
                              <td className="px-4 py-3">{[asset.brand, asset.model].filter(Boolean).join(" / ") || "—"}</td>
                              <td className="px-4 py-3">
                                {[
                                  asset.location_building,
                                  asset.location_floor,
                                  asset.location_room,
                                  asset.location_rack
                                ].filter(Boolean).join(" · ") || "Not recorded"}
                              </td>
                              <td className="px-4 py-3">{status}</td>
                              {technicalFields.filter((field) => field.is_enabled && !field.is_deleted).map((field) => {
                                const value = specs[field.field_key];
                                return (
                                  <td key={field.id} className="px-4 py-3">
                                    {typeof value === "boolean" ? (value ? "Yes" : "No") : value ?? "—"}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
              {assetsToMove.length > 0 && (
                <section>
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-600">
                    Available stock not assigned to this location ({assetsToMove.length})
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-slate-100">
                    <table className="w-full min-w-[720px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Asset ID</th>
                          <th className="px-4 py-3">Asset</th>
                          <th className="px-4 py-3">Brand / Model</th>
                          <th className="px-4 py-3">Current location</th>
                          <th className="px-4 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {assetsToMove.map((asset) => (
                          <tr key={asset.id} className="text-slate-700">
                            <td className="px-4 py-3 font-mono font-semibold">
                              <button type="button" onClick={() => openAssetCard(asset.id)}
                                className="text-indigo-700 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-900">
                                {asset.asset_number}
                              </button>
                            </td>
                            <td className="px-4 py-3">{asset.name}</td>
                            <td className="px-4 py-3">{[asset.brand, asset.model].filter(Boolean).join(" / ") || "—"}</td>
                            <td className="px-4 py-3">{asset.dashboard_location_name || "Unassigned"}</td>
                            <td className="px-4 py-3">
                              {canManage && (
                                <button type="button" disabled={movingAssetId === asset.id}
                                  onClick={() => handleMoveAsset(asset.id)}
                                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50">
                                  {movingAssetId === asset.id ? "Moving..." : "Move here"}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </div>
          )}
        </section>
      )}

      {showAssetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            role="dialog"
            aria-modal="true"
            onSubmit={handleCreateAssets}
            className="max-h-[90vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Add Asset</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedLocation?.name ? `${selectedLocation.name} · ` : ""}{selectedCategory.name}
                </p>
              </div>
              <button type="button" onClick={() => setShowAssetModal(false)} aria-label="Close asset form"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2 border-b border-slate-200">
              {[
                ["single", "Single Asset"],
                ["bulk", "Bulk Order"]
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setAssetMode(mode)}
                  className={`border-b-2 px-3 py-2 text-xs font-semibold ${
                    assetMode === mode
                      ? "border-indigo-600 text-indigo-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="block max-w-xs text-xs font-semibold text-slate-700">
              Generated asset ID
              <input
                readOnly
                value={generatedAssetNumber}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm text-indigo-700"
              />
              {assetNumberNotice && <span className="mt-1 block font-normal text-amber-700">{assetNumberNotice}</span>}
            </label>
            {assetMode === "bulk" && (
              <label className="block max-w-xs text-xs font-semibold text-slate-700">
                Number of identical assets *
                <input
                  type="number"
                  min="2"
                  max="100"
                  required
                  value={bulkQuantity}
                  onChange={(event) => setBulkQuantity(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Asset name *
                <input required maxLength={200} value={assetForm.name}
                  onChange={(event) => setAssetForm({ ...assetForm, name: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Brand *
                <input required maxLength={100} value={assetForm.brand}
                  onChange={(event) => setAssetForm({ ...assetForm, brand: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Model *
                <input required maxLength={100} value={assetForm.model}
                  onChange={(event) => setAssetForm({ ...assetForm, model: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              {assetMode === "single" && (
                <label className="text-xs font-semibold text-slate-700">
                  Serial number
                  <input maxLength={100} value={assetForm.serial_number}
                    onChange={(event) => setAssetForm({ ...assetForm, serial_number: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </label>
              )}
              <label className="text-xs font-semibold text-slate-700">
                Condition
                <select value={assetForm.condition}
                  onChange={(event) => setAssetForm({ ...assetForm, condition: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                  {["New", "Good", "Fair", "Poor"].map((condition) => <option key={condition}>{condition}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Purchase date
                <input type="date" value={assetForm.purchase_date}
                  onChange={(event) => setAssetForm({ ...assetForm, purchase_date: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Purchase cost
                <input type="number" min="0" step="0.01" value={assetForm.purchase_cost}
                  onChange={(event) => setAssetForm({ ...assetForm, purchase_cost: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                Description
                <textarea rows="2" maxLength={2000} value={assetForm.description}
                  onChange={(event) => setAssetForm({ ...assetForm, description: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
            </div>
            <section className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">Asset columns</h3>
                {canManageColumns && (
                  <button
                    type="button"
                    onClick={() => setShowColumnModal(true)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Columns3 className="h-3.5 w-3.5" />
                    Add Column
                  </button>
                )}
              </div>
              {technicalFields.some((field) => field.is_enabled && !field.is_deleted) && (
                <TechnicalSpecificationInputFields
                  fields={technicalFields}
                  values={specificationValues}
                  onChange={(key, value) => setSpecificationValues((current) => ({ ...current, [key]: value }))}
                  onDeleteField={canManageColumns ? (field) => handleDeleteColumn(field, "asset") : undefined}
                  deletingFieldId={deletingColumnId}
                />
              )}
            </section>
            {assetFormError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{assetFormError}</p>}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" disabled={assetSaving} onClick={() => setShowAssetModal(false)}
                className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" disabled={assetSaving}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                {assetSaving ? "Registering..." : assetMode === "bulk" ? `Create ${bulkQuantity} Assets` : "Register Asset"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showAssignAssetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            role="dialog"
            aria-modal="true"
            onSubmit={handleAssignAssetById}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Assign Asset</h2>
                <p className="mt-1 text-xs text-slate-500">{selectedCategory?.name} · Assets In Use</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAssignAssetModal(false)}
                aria-label="Close asset assignment form"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="block text-xs font-semibold text-slate-700">
              Asset ID / Asset Number *
              <input
                required
                maxLength={100}
                autoComplete="off"
                value={assignAssetLookup}
                onChange={(event) => {
                  setAssignAssetLookup(event.target.value);
                  setAssignLookupAsset(null);
                  setAssignAssetLookupError("");
                }}
                placeholder="Enter an asset ID or asset number"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </label>

            {loadingAssignAsset && <p className="text-xs text-slate-500">Looking up asset details...</p>}
            {assignAssetLookupError && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {assignAssetLookupError}
              </p>
            )}
            {assignLookupAsset && (
              <section className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-600">Asset details</h3>
                <dl className="grid gap-3 sm:grid-cols-2">
                  {[
                    ["Asset ID", assignLookupAsset.asset_number],
                    ["Asset name", assignLookupAsset.name],
                    ["Brand", assignLookupAsset.brand],
                    ["Model", assignLookupAsset.model],
                    ["Serial number", assignLookupAsset.serial_number],
                    ["Barcode", assignLookupAsset.barcode],
                    ["Category", assignLookupAsset.category_name],
                    ["Plant", assignLookupAsset.plant_name],
                    ["Current status", assignLookupAsset.status],
                    ["Condition", assignLookupAsset.condition],
                    ["Physical location", [
                      assignLookupAsset.location_building,
                      assignLookupAsset.location_floor,
                      assignLookupAsset.location_room,
                      assignLookupAsset.location_rack
                    ].filter(Boolean).join(" · ") || "Not recorded"],
                    ["Purchase date", assignLookupAsset.purchase_date],
                    ["Purchase cost", assignLookupAsset.purchase_cost],
                    ["Vendor", assignLookupAsset.vendor_name],
                    ["Warranty expiry", assignLookupAsset.warranty_expiry],
                    ["Assigned to", assignLookupAsset.assigned_employee_name],
                    ["Description", assignLookupAsset.description]
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
                      <dd className="mt-1 break-words text-sm text-slate-800">{value || "—"}</dd>
                    </div>
                  ))}
                  {technicalFields.filter((field) => field.is_enabled && !field.is_deleted).map((field) => {
                    let specs = {};
                    try {
                      specs = JSON.parse(assignLookupAsset.custom_specs_json || "{}");
                    } catch (parseError) {
                      console.error(`Could not read specifications for ${assignLookupAsset.asset_number}:`, parseError);
                    }
                    const value = specs[field.field_key];
                    return (
                      <div key={field.id}>
                        <dt className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          <span>{field.label}</span>
                          {canManageColumns && (
                            <button
                              type="button"
                              disabled={deletingColumnId === field.id}
                              onClick={() => handleDeleteColumn(field, "assignment")}
                              aria-label={`Delete ${field.label} column`}
                              title={`Delete ${field.label} column`}
                              className="rounded p-1 text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </dt>
                        <dd className="mt-1 break-words text-sm text-slate-800">
                          {value === undefined || value === null || value === ""
                            ? "—"
                            : typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
                {(assignLookupAsset.status !== "Available" || assignLookupAsset.category_id !== selectedCategory?.id) && (
                  <p role="alert" className="mt-3 text-xs text-rose-700">
                    Only available assets in the selected category can be assigned from this page.
                  </p>
                )}
              </section>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Employee ID *
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="off"
                  value={assignEmployeeCode}
                  onChange={(event) => setAssignEmployeeCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Enter 6-digit employee ID"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                {assignEmployeeCode && !isValidEmployeeCode && (
                  <span className="mt-1 block font-normal text-rose-700">Employee ID must be exactly 6 digits.</span>
                )}
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Assets In Use location *
                <select
                  required
                  value={assignLocationId}
                  onChange={(event) => setAssignLocationId(event.target.value)}
                  disabled={loadingAssignmentOptions || assignLocations.length === 0}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select a location...</option>
                  {assignLocations.map((location) => (
                    <option key={location.id} value={location.id}>{location.name}</option>
                  ))}
                </select>
              </label>
            </div>
            {canManageLocations && (
              <div>
                {!showAddLocationDetail ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAssignmentError("");
                      setNewLocationDetail("");
                      setShowAddLocationDetail(true);
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Add detail
                  </button>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <label className="flex-1 text-xs font-semibold text-slate-700">
                      New Assets In Use location
                      <input
                        required
                        maxLength={200}
                        value={newLocationDetail}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            handleCreateLocationDetail(event);
                          }
                        }}
                        onChange={(event) => setNewLocationDetail(event.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleCreateLocationDetail}
                      disabled={savingLocationDetail}
                      className="self-end rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {savingLocationDetail ? "Adding..." : "Add detail"}
                    </button>
                    <button
                      type="button"
                      disabled={savingLocationDetail}
                      onClick={() => setShowAddLocationDetail(false)}
                      className="self-end rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                )}
                <p className="mt-1 text-[11px] text-slate-500">
                  New location details are available for this category; only an Admin can remove them.
                </p>
              </div>
            )}
            {assignLocations.length === 0 && !loadingAssignmentOptions && (
              <p className="text-xs text-amber-700">
                Add an Assets In Use location before assigning this asset.
              </p>
            )}
            {assignmentError && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {assignmentError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={assigningAsset || savingLocationDetail}
                onClick={() => setShowAssignAssetModal(false)}
                className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={assigningAsset || loadingAssignAsset || !assignLookupAsset ||
                  assignLookupAsset.status !== "Available" ||
                  assignLookupAsset.category_id !== selectedCategory?.id ||
                  !isValidEmployeeCode || !assignLocationId}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {assigningAsset ? "Assigning..." : "Assign Asset"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showColumnModal && selectedCategory && (
        <TechnicalSpecificationQuickAddModal
          categoryId={selectedCategory.id}
          categoryName={selectedCategory.name}
          displayOrder={technicalFields.reduce((nextOrder, field) => Math.max(nextOrder, field.display_order + 1), 0)}
          onCancel={() => setShowColumnModal(false)}
          onCreated={(field) => {
            setTechnicalFields((current) => [...current, field]);
            setShowColumnModal(false);
          }}
        />
      )}

      {showMoveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            role="dialog"
            aria-modal="true"
            onSubmit={handleReassignAsset}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Move Asset</h2>
                <p className="mt-1 text-xs text-slate-500">{selectedCategory?.name} · Assets In Use</p>
              </div>
              <button
                type="button"
                onClick={() => setShowMoveModal(false)}
                aria-label="Close move form"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="block text-xs font-semibold text-slate-700">
              Asset ID / Asset Number *
              <input
                required
                maxLength={100}
                autoComplete="off"
                value={moveAssetLookup}
                onChange={(event) => {
                  setMoveAssetLookup(event.target.value);
                  setMoveLookupAsset(null);
                  setMoveAssetLookupError("");
                  setMoveError("");
                }}
                placeholder="Enter an asset ID or asset number"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </label>

            {loadingMoveAsset && <p className="text-xs text-slate-500">Looking up asset details...</p>}
            {moveAssetLookupError && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {moveAssetLookupError}
              </p>
            )}
            {moveLookupAsset && (
              <section className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-600">Current asset assignment</h3>
                <dl className="grid gap-3 sm:grid-cols-2">
                  {[
                    ["Asset ID", moveLookupAsset.asset_number],
                    ["Asset name", moveLookupAsset.name],
                    ["Category", moveLookupAsset.category_name],
                    ["Status", moveLookupAsset.status],
                    ["Current employee name", moveLookupAsset.assigned_employee_name],
                    ["Current employee ID", moveLookupAsset.assigned_employee_code]
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
                      <dd className="mt-1 break-words text-sm text-slate-800">{value || "—"}</dd>
                    </div>
                  ))}
                </dl>
                {(moveLookupAsset.status !== "Assigned" || moveLookupAsset.category_id !== selectedCategory?.id) && (
                  <p role="alert" className="mt-3 text-xs text-rose-700">
                    Only assets currently in use in this category can be moved here.
                  </p>
                )}
              </section>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                New employee ID *
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="off"
                  value={moveEmployeeCode}
                  onChange={(event) => setMoveEmployeeCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Enter 6-digit employee ID"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                {moveEmployeeCode && !isValidMoveEmployeeCode && (
                  <span className="mt-1 block font-normal text-rose-700">Employee ID must be exactly 6 digits.</span>
                )}
              </label>
              <label className="text-xs font-semibold text-slate-700">
                New employee name *
                <input
                  required
                  maxLength={150}
                  value={moveEmployeeName}
                  onChange={(event) => setMoveEmployeeName(event.target.value)}
                  placeholder="Enter employee name"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                Destination Assets In Use location *
                <select
                  required
                  value={moveLocationId}
                  onChange={(event) => setMoveLocationId(event.target.value)}
                  disabled={loadingMoveLocations || moveLocations.length === 0}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select a location...</option>
                  {moveLocations.map((location) => (
                    <option key={location.id} value={location.id}>{location.name}</option>
                  ))}
                </select>
                {moveLocations.length === 0 && !loadingMoveLocations && (
                  <span className="mt-1 block font-normal text-amber-700">Create an Assets In Use location before moving this asset.</span>
                )}
              </label>
            </div>
            {loadingMoveLocations && <p className="text-xs text-slate-500">Loading destination locations...</p>}
            {moveError && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{moveError}</p>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={savingMove}
                onClick={() => setShowMoveModal(false)}
                className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMove || loadingMoveAsset || loadingMoveLocations || !moveLookupAsset ||
                  moveLookupAsset.status !== "Assigned" ||
                  moveLookupAsset.category_id !== selectedCategory?.id ||
                  !isValidMoveEmployeeCode || !moveEmployeeName.trim() || !moveLocationId}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingMove ? "Moving..." : "Confirm Move"}
              </button>
            </div>
          </form>
        </div>
      )}

      {(loadingAssetDetail || assetDetailError || selectedAsset) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <section role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
            {loadingAssetDetail ? (
              <p className="p-8 text-center text-sm text-slate-500">Loading asset details...</p>
            ) : assetDetailError ? (
              <div className="space-y-4">
                <p role="alert" className="text-sm text-rose-700">{assetDetailError}</p>
                <button type="button" onClick={() => setAssetDetailError("")} className="rounded-lg px-3 py-2 text-xs hover:bg-slate-100">Close</button>
              </div>
            ) : selectedAsset && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-sm font-bold text-indigo-700">{selectedAsset.asset_number}</p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">{selectedAsset.name}</h2>
                  </div>
                  <button type="button" onClick={() => setSelectedAsset(null)} aria-label="Close asset details"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-5 grid gap-5 md:grid-cols-[1fr_auto]">
                  <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      ["Brand", selectedAsset.brand],
                      ["Model", selectedAsset.model],
                      ["Serial number", selectedAsset.serial_number],
                      ["Barcode", selectedAsset.barcode],
                      ["Category", selectedAsset.category_name],
                      ["Status", selectedAsset.status],
                      ["Assigned to", selectedAsset.current_custodian],
                      ["Employee ID", selectedAsset.assigned_employee_code],
                      ["Condition", selectedAsset.condition],
                      ["Physical location", [selectedAsset.location_building, selectedAsset.location_floor, selectedAsset.location_room, selectedAsset.location_rack].filter(Boolean).join(" · ")],
                      ["Purchase date", selectedAsset.purchase_date],
                      ["Purchase cost", selectedAsset.purchase_cost],
                      ["Vendor", selectedAsset.vendor_name],
                      ["Warranty expiry", selectedAsset.warranty_expiry],
                      ["Description", selectedAsset.description]
                    ].filter(([, value]) => value !== null && value !== undefined && value !== "").map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
                        <dd className="mt-1 break-words text-sm text-slate-800">{String(value)}</dd>
                      </div>
                    ))}
                    {technicalFields.filter((field) => field.is_enabled && !field.is_deleted).map((field) => {
                      let values = {};
                      try {
                        values = JSON.parse(selectedAsset.custom_specs_json || "{}");
                      } catch (parseError) {
                        console.error("Could not read asset specifications:", parseError);
                      }
                      const value = values[field.field_key];
                      if (value === undefined || value === null || value === "") return null;
                      return (
                        <div key={field.id}>
                          <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{field.label}</dt>
                          <dd className="mt-1 break-words text-sm text-slate-800">{typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)}</dd>
                        </div>
                      );
                    })}
                  </dl>
                  <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 p-4">
                    {assetQr ? <img src={assetQr} alt={`QR code for ${selectedAsset.asset_number}`} className="h-40 w-40" /> :
                      assetQrError ? <p role="alert" className="max-w-40 text-center text-xs text-rose-700">{assetQrError}</p> :
                        <p className="p-10 text-xs text-slate-500">Generating QR...</p>}
                    <span className="font-mono text-xs font-semibold text-slate-700">{selectedAsset.asset_number}</span>
                    <button type="button" disabled={!assetQr} onClick={() => setShowPrintLabel(true)}
                      className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                      <Printer className="h-3.5 w-3.5" />
                      Print QR
                    </button>
                    {onNavigate && canManage && (
                      <button type="button" onClick={() => onNavigate(`/inventory/${selectedAsset.id}`)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        Edit / Manage Asset
                      </button>
                    )}
                  </div>
                </div>
                {assignmentNotice && (
                  <p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                    {assignmentNotice}
                  </p>
                )}
                {assignmentError && (
                  <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                    {assignmentError}
                  </p>
                )}
                {canManage && selectedAsset.status === "Available" && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    {!showAssignForm ? (
                      <button type="button" onClick={openAssignForm}
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
                        Assign to Employee
                      </button>
                    ) : (
                      <form onSubmit={handleAssignAsset} className="grid gap-3 sm:grid-cols-2">
                        <label className="text-xs font-semibold text-slate-700">
                          Employee ID *
                          <input
                            required
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            autoComplete="off"
                            value={assignEmployeeCode}
                            onChange={(event) => setAssignEmployeeCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="Enter 6-digit employee ID"
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                          />
                          {assignEmployeeCode && !isValidEmployeeCode && (
                            <span className="mt-1 block font-normal text-rose-700">Employee ID must be exactly 6 digits.</span>
                          )}
                        </label>
                        <label className="text-xs font-semibold text-slate-700">
                          Assets In Use location *
                          <select value={assignLocationId}
                            required
                            onChange={(event) => setAssignLocationId(event.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                            <option value="">Select a location...</option>
                            {assignLocations.map((location) => (
                              <option key={location.id} value={location.id}>{location.name}</option>
                            ))}
                          </select>
                        </label>
                        {assignLocations.length === 0 && (
                          <p className="text-xs text-amber-700 sm:col-span-2">
                            Add an Assets In Use location before assigning this asset.
                          </p>
                        )}
                        <div className="flex justify-end gap-2 sm:col-span-2">
                          <button type="button" disabled={assigningAsset} onClick={() => setShowAssignForm(false)}
                            className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-50">
                            Cancel
                          </button>
                          <button type="submit" disabled={assigningAsset || !isValidEmployeeCode || !assignLocationId}
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                            {assigningAsset ? "Assigning..." : "Confirm Assignment"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {showPrintLabel && selectedAsset && (
        <QrOnlyPrintModal asset={selectedAsset} onClose={() => setShowPrintLabel(false)} />
      )}

      {showLocationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form onSubmit={handleCreateLocation} className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div>
              <h2 className="text-base font-bold text-slate-900">New Location</h2>
              <p className="mt-1 text-xs text-slate-500">{selectedCategory.name} · {title}</p>
            </div>
            <label className="block text-xs font-semibold text-slate-700">
              Location name *
              <input
                required
                maxLength={200}
                value={locationName}
                onChange={(event) => setLocationName(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm font-normal text-slate-900"
              />
            </label>
            {formError && <p role="alert" className="text-xs text-rose-700">{formError}</p>}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setShowLocationModal(false)} className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                {saving ? "Saving..." : "Add Location"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showCategoryModal && (
        <HardwareCategoryCreateModal
          onCancel={() => setShowCategoryModal(false)}
          onCreated={handleCategoryCreated}
        />
      )}
    </div>
  );
};

export { AssetStatusDashboard };
