const qrFieldNames = [
  "id",
  "asset_number",
  "serial_number",
  "barcode",
  "name",
  "category_id",
  "category_name",
  "brand",
  "model",
  "plant_id",
  "plant_name",
  "department_id",
  "location_id",
  "location_building",
  "location_floor",
  "location_room",
  "location_rack",
  "status",
  "condition",
  "purchase_date",
  "purchase_cost",
  "vendor_id",
  "vendor_name",
  "po_number",
  "invoice_number",
  "warranty_start",
  "warranty_expiry",
  "amc_details",
  "assigned_to_employee_id",
  "assigned_date",
  "current_custodian",
  "description",
  "custom_specs_json"
];

export function createAssetQrPayload(asset) {
  const payload = Object.fromEntries(
    qrFieldNames
      .filter((key) => asset?.[key] !== undefined && asset[key] !== null && asset[key] !== "")
      .map((key) => [key, asset[key]])
  );
  return JSON.stringify(payload);
}

export function getAssetNumberFromQr(code) {
  const text = String(code || "").trim();
  try {
    const payload = JSON.parse(text);
    if (payload && typeof payload === "object" && !Array.isArray(payload)) {
      const assetNumber = payload.asset_number || payload.assetNumber || payload.asset_id || payload.id;
      if (typeof assetNumber === "string" && assetNumber.trim())
        return assetNumber.trim();
    }
  } catch {
    return text;
  }
  return text;
}
