using System.Globalization;
using System.Text.Json;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using ClosedXML.Excel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QRCoder;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/assets")]
[Authorize]
public sealed class AssetsController(
    ApplicationDbContext db,
    IActivityService activity,
    ITechnicalSpecificationService technicalSpecifications) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAssets(
        [FromQuery(Name = "category_id")] string? categoryId,
        [FromQuery] string? status,
        [FromQuery] string? condition,
        [FromQuery(Name = "department_id")] string? departmentId,
        [FromQuery] string? search,
        [FromQuery(Name = "warranty_status")] string? warrantyStatus,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 25,
        [FromQuery(Name = "sort_by")] string? sortBy = "created_at",
        [FromQuery(Name = "sort_order")] string? sortOrder = "DESC",
        CancellationToken cancellationToken = default)
    {
        var query = ChennaiAssets();
        if (HasFilter(categoryId))
            query = query.Where(asset => asset.CategoryId == categoryId);
        if (HasFilter(status))
            query = query.Where(asset => asset.Status == status);
        if (HasFilter(condition))
            query = query.Where(asset => asset.Condition == condition);
        if (HasFilter(departmentId))
            query = query.Where(asset => asset.DepartmentId == departmentId);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(asset =>
                asset.AssetNumber.Contains(term) ||
                asset.Name.Contains(term) ||
                (asset.SerialNumber != null && asset.SerialNumber.Contains(term)) ||
                (asset.Barcode != null && asset.Barcode.Contains(term)) ||
                asset.Brand.Contains(term) ||
                asset.Model.Contains(term) ||
                db.Employees.Any(employee => employee.Id == asset.AssignedToEmployeeId &&
                    (employee.FullName.Contains(term) || employee.EmployeeId.Contains(term))) ||
                (asset.Location != null && (
                    asset.Location.Room.Contains(term) ||
                    asset.Location.Building.Contains(term))));
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        query = warrantyStatus switch
        {
            "active" => query.Where(asset => asset.WarrantyExpiry >= today),
            "expired" => query.Where(asset => asset.WarrantyExpiry < today),
            "expiring_soon" => query.Where(asset => asset.WarrantyExpiry >= today && asset.WarrantyExpiry <= today.AddDays(60)),
            _ => query
        };

        var total = await query.CountAsync(cancellationToken);
        var pageNumber = Math.Max(1, page);
        var pageSize = Math.Clamp(limit, 1, 200);
        var descending = !string.Equals(sortOrder, "ASC", StringComparison.OrdinalIgnoreCase);
        query = (sortBy?.ToLowerInvariant(), descending) switch
        {
            ("asset_number", false) => query.OrderBy(asset => asset.AssetNumber),
            ("asset_number", true) => query.OrderByDescending(asset => asset.AssetNumber),
            ("name", false) => query.OrderBy(asset => asset.Name),
            ("name", true) => query.OrderByDescending(asset => asset.Name),
            ("status", false) => query.OrderBy(asset => asset.Status),
            ("status", true) => query.OrderByDescending(asset => asset.Status),
            ("condition", false) => query.OrderBy(asset => asset.Condition),
            ("condition", true) => query.OrderByDescending(asset => asset.Condition),
            ("brand", false) => query.OrderBy(asset => asset.Brand),
            ("brand", true) => query.OrderByDescending(asset => asset.Brand),
            ("purchase_date", false) => query.OrderBy(asset => asset.PurchaseDate),
            ("purchase_date", true) => query.OrderByDescending(asset => asset.PurchaseDate),
            ("created_at", false) => query.OrderBy(asset => asset.CreatedAt),
            _ => query.OrderByDescending(asset => asset.CreatedAt)
        };

        var assets = await SelectAssets(query)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);
        return Ok(new Dictionary<string, object>
        {
            ["assets"] = assets,
            ["pagination"] = new Dictionary<string, object>
            {
                ["total"] = total,
                ["page"] = pageNumber,
                ["limit"] = pageSize,
                ["totalPages"] = (int)Math.Ceiling(total / (double)pageSize)
            }
        });
    }

    [HttpGet("next-number")]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> GetNextAssetNumber(
        [FromQuery(Name = "category_id")] string? categoryId,
        [FromQuery(Name = "dashboard_location_id")] string? dashboardLocationId,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(categoryId))
            return BadRequest(new { error = "An asset category is required." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, categoryId, cancellationToken))
            return NotFound(new { error = "Asset category was not found." });

        if (!string.IsNullOrWhiteSpace(dashboardLocationId))
        {
            var locationExists = await db.AssetDashboardFields.AnyAsync(location =>
                location.Id == dashboardLocationId &&
                location.CategoryId == categoryId &&
                location.DashboardStatus == "Available",
                cancellationToken);
            if (!locationExists)
                return BadRequest(new { error = "The selected location must be an Available Stock location for this asset category." });
        }

        var category = await db.AssetCategories.FirstOrDefaultAsync(item => item.Id == categoryId, cancellationToken);
        if (category is null)
            return NotFound(new { error = "Asset category was not found." });

        return Ok(new { asset_number = await NextAssetNumberAsync(category.Prefix, cancellationToken) });
    }

    [HttpGet("lookup/{queryValue}")]
    public async Task<IActionResult> Lookup(string queryValue, CancellationToken cancellationToken)
    {
        var cleanQuery = CleanLookupValue(queryValue);
        var asset = await SelectAssets(ChennaiAssets().Where(candidate =>
                candidate.AssetNumber.ToUpper() == cleanQuery.ToUpper() ||
                candidate.Id == cleanQuery ||
                candidate.SerialNumber != null && candidate.SerialNumber.ToUpper() == cleanQuery.ToUpper() ||
                candidate.Barcode != null && candidate.Barcode.ToUpper() == cleanQuery.ToUpper()))
            .FirstOrDefaultAsync(cancellationToken);
        return asset is null
            ? NotFound(new { error = $"Asset matching '{cleanQuery}' was not found in the system." })
            : Ok(new { asset });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetAsset(string id, CancellationToken cancellationToken)
    {
        var asset = await SelectAssets(ChennaiAssets().Where(candidate =>
                candidate.Id == id || candidate.AssetNumber == id))
            .FirstOrDefaultAsync(cancellationToken);
        if (asset is null)
            return NotFound(new { error = "Asset not found" });

        var assignmentHistory = await db.AssetAssignments
            .Where(item => item.AssetId == asset.Id && item.PlantId == PlantScope.PlantId)
            .OrderByDescending(item => item.AssignmentDate)
            .ThenByDescending(item => item.CreatedAt)
            .Select(item => new
            {
                item.Id,
                item.AssetId,
                item.EmployeeId,
                item.PlantId,
                item.DepartmentId,
                item.AssignmentDate,
                item.ExpectedReturnDate,
                item.ActualReturnDate,
                item.AssignmentType,
                item.HandoverRemarks,
                item.AssignedByUserId,
                item.ReturnCondition,
                item.ReturnRemarks,
                item.ReceivedByUserId,
                item.Status,
                item.CreatedAt,
                employee_name = item.Employee.FullName,
                employee_code = item.Employee.EmployeeId,
                employee_dept = item.Employee.Department
            })
            .ToListAsync(cancellationToken);
        var maintenanceHistory = await db.MaintenanceTickets
            .Where(item => item.AssetId == asset.Id)
            .OrderByDescending(item => item.ReportedDate)
            .Select(item => new
            {
                item.Id,
                item.TicketNumber,
                item.AssetId,
                issue_description = item.ProblemDescription,
                item.Priority,
                item.Status,
                item.ReportedDate,
                resolved_date = item.CompletionDate,
                item.VendorId,
                vendor_name = item.Vendor == null ? null : item.Vendor.Name
            })
            .ToListAsync(cancellationToken);
        var auditHistory = await db.AssetAuditItems
            .Where(item => item.AssetId == asset.Id && item.AuditSession.PlantId == PlantScope.PlantId)
            .OrderByDescending(item => item.ScannedAt)
            .Select(item => new
            {
                item.Id,
                item.AuditSessionId,
                item.AssetId,
                status = item.VerificationStatus,
                item.ScannedAt,
                remarks = item.DiscrepancyNotes,
                audit_number = item.AuditSession.AuditNumber,
                audit_title = item.AuditSession.Title
            })
            .ToListAsync(cancellationToken);
        var disposalInfo = await db.AssetDisposals
            .Where(item => item.AssetId == asset.Id)
            .Select(item => new
            {
                item.Id,
                item.AssetId,
                item.RetirementReason,
                item.RetirementDate,
                item.AssetCondition,
                item.DataWipingConfirmed,
                item.DisposalMethod,
                item.ScrapValue,
                item.DisposalVendor,
                item.ApprovedByUserId,
                item.Remarks,
                item.CreatedAt,
                approved_by_name = db.Users.Where(user => user.Id == item.ApprovedByUserId).Select(user => user.FullName).FirstOrDefault()
            })
            .FirstOrDefaultAsync(cancellationToken);
        var activityLogs = await db.ActivityLogs
            .Where(log => log.EntityType == "Asset" &&
                (log.EntityId == asset.Id || log.EntityReference == asset.AssetNumber))
            .OrderByDescending(log => log.Timestamp)
            .ToListAsync(cancellationToken);
        return Ok(new Dictionary<string, object>
        {
            ["asset"] = asset,
            ["assignmentHistory"] = assignmentHistory,
            ["maintenanceHistory"] = maintenanceHistory,
            ["auditHistory"] = auditHistory,
            ["disposalInfo"] = disposalInfo!,
            ["activityLogs"] = activityLogs
        });
    }

    [HttpGet("export")]
    public async Task<IActionResult> ExportAssets(
        [FromQuery] string? format,
        [FromQuery(Name = "category_id")] string? categoryId,
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var assets = ChennaiAssets();
        if (HasFilter(categoryId))
            assets = assets.Where(asset => asset.CategoryId == categoryId);
        if (HasFilter(status))
            assets = assets.Where(asset => asset.Status == status);
        var rows = await assets.OrderBy(asset => asset.AssetNumber)
            .Select(asset => new
            {
                asset.AssetNumber,
                asset.Name,
                category = asset.Category.Name,
                asset.Brand,
                asset.Model,
                asset.SerialNumber,
                plant = asset.Plant.Name,
                building = asset.Location == null ? null : asset.Location.Building,
                room = asset.Location == null ? null : asset.Location.Room,
                rack = asset.Location == null ? null : asset.Location.Rack,
                asset.Status,
                asset.Condition,
                asset.PurchaseDate,
                asset.PurchaseCost,
                vendor = asset.Vendor == null ? null : asset.Vendor.Name,
                asset.WarrantyExpiry,
                assigned_to = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.FullName).FirstOrDefault(),
                emp_code = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.EmployeeId).FirstOrDefault(),
                custom_specs_json = asset.AssetSpecification == null ? null : asset.AssetSpecification.CustomSpecsJson
            }).ToListAsync(cancellationToken);

        var fieldDefinitions = await technicalSpecifications.GetFieldsAsync(cancellationToken);
        var valuesByAsset = rows.ToDictionary(
            row => row.AssetNumber,
            row => ParseSpecificationValues(row.custom_specs_json));
        var specificationKeys = fieldDefinitions
            .OrderBy(field => field.DisplayOrder)
            .Select(field => field.FieldKey)
            .Concat(valuesByAsset.Values.SelectMany(values => values.Keys).Order(StringComparer.Ordinal))
            .Distinct(StringComparer.Ordinal)
            .ToArray();
        using var workbook = new XLWorkbook();
        var sheet = workbook.Worksheets.Add("Asset Register");
        var headers = new[]
        {
            "Asset Number", "Asset Name", "Category", "Brand", "Model", "Serial Number", "Plant",
            "Building", "Room / Rack", "Status", "Condition", "Purchase Date", "Cost (INR)",
            "Vendor", "Warranty Expiry", "Assigned To", "Employee ID"
        }.Concat(specificationKeys.Select(key =>
            fieldDefinitions.FirstOrDefault(field => field.FieldKey == key)?.Label ?? key)).ToArray();
        for (var index = 0; index < headers.Length; index++)
        {
            sheet.Cell(1, index + 1).Value = headers[index];
            sheet.Cell(1, index + 1).Style.Font.Bold = true;
        }
        for (var index = 0; index < rows.Count; index++)
        {
            var asset = rows[index];
            var cells = new object?[]
            {
                asset.AssetNumber, asset.Name, asset.category, asset.Brand, asset.Model, asset.SerialNumber,
                asset.plant, asset.building, $"{asset.room ?? ""} {(asset.rack is null ? "" : $"({asset.rack})")}".Trim(),
                asset.Status, asset.Condition, asset.PurchaseDate?.ToString("yyyy-MM-dd"),
                asset.PurchaseCost, asset.vendor, asset.WarrantyExpiry?.ToString("yyyy-MM-dd"),
                asset.assigned_to, asset.emp_code
            }.Concat(specificationKeys.Select(key =>
                valuesByAsset[asset.AssetNumber].TryGetValue(key, out var value) ? FormatSpecificationValue(value) : "")).ToArray();
            for (var column = 0; column < cells.Length; column++)
                sheet.Cell(index + 2, column + 1).Value = XLCellValue.FromObject(cells[column]);
        }
        sheet.Columns().AdjustToContents();
        using var stream = new MemoryStream();
        if (string.Equals(format, "csv", StringComparison.OrdinalIgnoreCase))
        {
            var csv = new System.Text.StringBuilder();
            csv.AppendLine(string.Join(",", headers.Select(EscapeCsv)));
            foreach (var row in rows)
            {
                var values = new[]
                {
                    row.AssetNumber, row.Name, row.category, row.Brand, row.Model, row.SerialNumber ?? "",
                    row.plant, row.building ?? "", $"{row.room ?? ""} {(row.rack is null ? "" : $"({row.rack})")}".Trim(),
                    row.Status, row.Condition, row.PurchaseDate?.ToString("yyyy-MM-dd") ?? "",
                    row.PurchaseCost?.ToString(CultureInfo.InvariantCulture) ?? "", row.vendor ?? "",
                    row.WarrantyExpiry?.ToString("yyyy-MM-dd") ?? "", row.assigned_to ?? "", row.emp_code ?? ""
                }.Concat(specificationKeys.Select(key =>
                    valuesByAsset[row.AssetNumber].TryGetValue(key, out var value) ? FormatSpecificationValue(value) : "")).ToArray();
                csv.AppendLine(string.Join(",", values.Select(EscapeCsv)));
            }
            return File(System.Text.Encoding.UTF8.GetBytes(csv.ToString()), "text/csv", "AssetSphere-Asset-Register.csv");
        }
        workbook.SaveAs(stream);
        return File(stream.ToArray(),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "AssetSphere-Asset-Register.xlsx");
    }

    [HttpGet("{id}/qr")]
    [AllowAnonymous]
    public async Task<IActionResult> GetQrCode(string id, CancellationToken cancellationToken)
    {
        var asset = await db.Assets.Where(item =>
                item.PlantId == PlantScope.PlantId && !item.IsDeleted &&
                (item.Id == id || item.AssetNumber == id))
            .Select(item => new { item.AssetNumber, item.Name, item.Brand, item.Model })
            .FirstOrDefaultAsync(cancellationToken);
        if (asset is null)
            return NotFound(new { error = "Asset not found in Chennai Plant." });
        using var generator = new QRCodeGenerator();
        using var qrData = generator.CreateQrCode(asset.AssetNumber, QRCodeGenerator.ECCLevel.H);
        var png = new PngByteQRCode(qrData);
        var bytes = png.GetGraphic(10);
        return Ok(new
        {
            asset_number = asset.AssetNumber,
            asset.Name,
            qr_data = asset.AssetNumber,
            qr_image = $"data:image/png;base64,{Convert.ToBase64String(bytes)}"
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> CreateAsset([FromBody] CreateAssetBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.Name) || string.IsNullOrWhiteSpace(body.CategoryId) ||
            string.IsNullOrWhiteSpace(body.PlantId) || string.IsNullOrWhiteSpace(body.Brand) ||
            string.IsNullOrWhiteSpace(body.Model))
            return BadRequest(new { error = "Name, Category, Plant, Brand, and Model are required" });
        if (!body.PlantId.Equals(PlantScope.PlantId, StringComparison.OrdinalIgnoreCase))
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "Assets can only be created for Chennai Plant." });
        if (!await db.AssetCategories.AnyAsync(item => item.Id == body.CategoryId, cancellationToken))
            return BadRequest(new { error = "Asset category was not found." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, body.CategoryId, cancellationToken))
            return Forbid();
        var departmentId = NormalizeOptionalId(body.DepartmentId);
        var locationId = NormalizeOptionalId(body.LocationId);
        var dashboardLocationId = NormalizeOptionalId(body.DashboardLocationId);
        var vendorId = NormalizeOptionalId(body.VendorId);
        var modelId = NormalizeOptionalId(body.ModelId);
        var referenceError = await ValidateAssetReferencesAsync(departmentId, locationId, vendorId, modelId, body.CategoryId, cancellationToken);
        if (referenceError is not null)
            return BadRequest(new { error = referenceError });
        if (dashboardLocationId is not null &&
            !await db.AssetDashboardFields.AnyAsync(location =>
                location.Id == dashboardLocationId &&
                location.CategoryId == body.CategoryId &&
                location.DashboardStatus == "Available",
                cancellationToken))
            return BadRequest(new { error = "The selected location must be an Available Stock location for this asset category." });
        if (!string.IsNullOrWhiteSpace(body.SerialNumber) &&
            await db.Assets.AnyAsync(item => item.SerialNumber == body.SerialNumber.Trim() && !item.IsDeleted, cancellationToken))
            return BadRequest(new { error = $"An asset with Serial Number '{body.SerialNumber}' already exists." });
        var specifications = await technicalSpecifications.ValidateAndMergeValuesAsync(
            body.CategoryId, body.CustomSpecsJson ?? "{}", null, cancellationToken);
        if (specifications.Error is not null)
            return BadRequest(new { error = specifications.Error });
        string assetNumber = string.Empty;
        string assetId = string.Empty;
        Asset asset = null!;

        var strategy = db.Database.CreateExecutionStrategy();

        await strategy.ExecuteAsync(async () =>
        {
            await using var transaction =
                await db.Database.BeginTransactionAsync(cancellationToken);

            var category = await db.AssetCategories.FirstAsync(
                item => item.Id == body.CategoryId,
                cancellationToken);

            assetNumber = await NextAssetNumberAsync(
                category.Prefix,
                cancellationToken);

            assetId = $"ast-{assetNumber.ToLowerInvariant()}";

            var now = DateTime.UtcNow;
            var purchaseDate = body.PurchaseDate
                ?? DateOnly.FromDateTime(now);

            asset = new Asset
            {
                Id = assetId,
                AssetNumber = assetNumber,
                SerialNumber = string.IsNullOrWhiteSpace(body.SerialNumber)
                    ? null
                    : body.SerialNumber.Trim(),
                Barcode = string.IsNullOrWhiteSpace(body.Barcode)
                    ? null
                    : body.Barcode.Trim(),
                Name = body.Name.Trim(),
                CategoryId = body.CategoryId,
                ModelId = modelId,
                Brand = body.Brand.Trim(),
                Model = body.Model.Trim(),
                PlantId = PlantScope.PlantId,
                DepartmentId = departmentId,
                LocationId = locationId,
                DashboardLocationId = dashboardLocationId,
                Status = "Available",
                Condition = body.Condition ?? "New",
                PurchaseDate = purchaseDate,
                PurchaseCost = body.PurchaseCost ?? 0m,
                VendorId = vendorId,
                PoNumber = body.PoNumber,
                InvoiceNumber = body.InvoiceNumber,
                WarrantyStart = body.WarrantyStart ?? purchaseDate,
                WarrantyExpiry = body.WarrantyExpiry,
                AmcDetails = body.AmcDetails,
                ImageUrl = body.ImageUrl,
                Description = body.Description,
                QrCodeData = assetNumber,
                CreatedAt = now,
                UpdatedAt = now,
                IsDeleted = false
            };

            db.Assets.Add(asset);

            db.AssetSpecifications.Add(new AssetSpecification
            {
                Id = $"spec-{assetId}",
                AssetId = assetId,
                CustomSpecsJson = specifications.Json
            });

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        });
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        await activity.LogAsync(userId, User.Identity?.Name ?? userId, "ASSET_CREATED", "Asset", assetId, assetNumber,
            newValues: new { assetNumber, asset.Name, asset.Brand, asset.Model, plant_id = asset.PlantId, asset.Condition },
            remarks: $"Registered asset {assetNumber} ({asset.Name})",
            cancellationToken: cancellationToken);
        await activity.NotifyAsync(null, "New Asset Registered",
            $"{assetNumber} ({asset.Brand} {asset.Model}) added to inventory in Chennai Plant",
            "info", $"/inventory/{assetId}", cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new
        {
            asset = await SelectAssets(ChennaiAssets().Where(item => item.Id == assetId)).FirstAsync(cancellationToken),
            asset_number = assetNumber
        });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> UpdateAsset(string id, [FromBody] UpdateAssetBody body, CancellationToken cancellationToken)
    {
        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == id && item.PlantId == PlantScope.PlantId && !item.IsDeleted, cancellationToken);
        if (asset is null)
            return NotFound(new { error = "Asset not found" });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, asset.CategoryId, cancellationToken))
            return NotFound(new { error = "Asset not found" });
        if (body.PlantId is not null && body.PlantId != PlantScope.PlantId)
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "Assets cannot be moved to another plant." });
        var departmentId = body.DepartmentId is null ? asset.DepartmentId : NormalizeOptionalId(body.DepartmentId);
        var locationId = body.LocationId is null ? asset.LocationId : NormalizeOptionalId(body.LocationId);
        var vendorId = body.VendorId is null ? asset.VendorId : NormalizeOptionalId(body.VendorId);
        var referenceError = await ValidateAssetReferencesAsync(departmentId, locationId, vendorId, null, asset.CategoryId, cancellationToken);
        if (referenceError is not null)
            return BadRequest(new { error = referenceError });
        if (body.SerialNumber is not null &&
            await db.Assets.AnyAsync(item => item.Id != id && item.SerialNumber == body.SerialNumber.Trim() && !item.IsDeleted, cancellationToken))
            return BadRequest(new { error = "Serial number is already assigned to another asset." });
        asset.Name = body.Name ?? asset.Name;
        asset.DepartmentId = departmentId;
        asset.LocationId = locationId;
        asset.Condition = body.Condition ?? asset.Condition;
        asset.PurchaseDate = body.PurchaseDate ?? asset.PurchaseDate;
        asset.PurchaseCost = body.PurchaseCost ?? asset.PurchaseCost;
        asset.VendorId = vendorId;
        asset.PoNumber = body.PoNumber ?? asset.PoNumber;
        asset.InvoiceNumber = body.InvoiceNumber ?? asset.InvoiceNumber;
        asset.WarrantyStart = body.WarrantyStart ?? asset.WarrantyStart;
        asset.WarrantyExpiry = body.WarrantyExpiry ?? asset.WarrantyExpiry;
        asset.AmcDetails = body.AmcDetails ?? asset.AmcDetails;
        asset.SerialNumber = body.SerialNumber ?? asset.SerialNumber;
        asset.Barcode = body.Barcode ?? asset.Barcode;
        asset.Description = body.Description ?? asset.Description;
        asset.ImageUrl = body.ImageUrl ?? asset.ImageUrl;
        asset.UpdatedAt = DateTime.UtcNow;
        if (body.CustomSpecsJson is not null)
        {
            var spec = await db.AssetSpecifications.FirstOrDefaultAsync(item => item.AssetId == id, cancellationToken);
            var specifications = await technicalSpecifications.ValidateAndMergeValuesAsync(
                asset.CategoryId, body.CustomSpecsJson, spec?.CustomSpecsJson, cancellationToken);
            if (specifications.Error is not null)
                return BadRequest(new { error = specifications.Error });
            if (spec is null)
            {
                spec = new AssetSpecification { Id = $"spec-{id}", AssetId = id };
                db.AssetSpecifications.Add(spec);
            }
            spec.CustomSpecsJson = specifications.Json;
        }
        await db.SaveChangesAsync(cancellationToken);
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        await activity.LogAsync(userId, User.Identity?.Name ?? userId, "ASSET_UPDATED", "Asset", id, asset.AssetNumber,
            previousValues: new { condition = asset.Condition, location_id = asset.LocationId },
            newValues: new { body.Condition, location_id = body.LocationId },
            remarks: $"Updated details for {asset.AssetNumber}",
            cancellationToken: cancellationToken);
        return Ok(new { asset = await SelectAssets(ChennaiAssets().Where(item => item.Id == id)).FirstAsync(cancellationToken) });
    }

    [HttpPost("{id}/retire")]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> RetireAsset(string id, [FromBody] RetireAssetBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.RetirementReason) || string.IsNullOrWhiteSpace(body.DisposalMethod))
            return BadRequest(new { error = "Retirement reason and disposal method are required" });
        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == id && item.PlantId == PlantScope.PlantId && !item.IsDeleted, cancellationToken);
        if (asset is null)
            return NotFound(new { error = "Asset not found" });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, asset.CategoryId, cancellationToken))
            return NotFound(new { error = "Asset not found" });
        if (asset.Status == "Retired")
            return BadRequest(new { error = "Asset is already marked as Retired" });
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        db.AssetDisposals.Add(new AssetDisposal
        {
            Id = $"disp-{Guid.NewGuid():N}",
            AssetId = asset.Id,
            RetirementReason = body.RetirementReason,
            RetirementDate = body.RetirementDate ?? DateOnly.FromDateTime(DateTime.UtcNow),
            AssetCondition = body.AssetCondition ?? asset.Condition,
            DataWipingConfirmed = body.DataWipingConfirmed,
            DisposalMethod = body.DisposalMethod,
            ScrapValue = body.ScrapValue,
            DisposalVendor = body.DisposalVendor,
            ApprovedByUserId = userId,
            Remarks = body.Remarks,
            CreatedAt = DateTime.UtcNow
        });
        asset.Status = "Retired";
        asset.Condition = body.AssetCondition ?? asset.Condition;
        asset.AssignedToEmployeeId = null;
        asset.CurrentCustodian = null;
        asset.AssignedDate = null;
        asset.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await activity.LogAsync(userId, User.Identity?.Name ?? userId, "ASSET_RETIRED", "Asset", id, asset.AssetNumber,
            previousValues: new { status = "Active" },
            newValues: new { status = "Retired", body.DisposalMethod, body.ScrapValue },
            remarks: $"Disposed via {body.DisposalMethod}. Reason: {body.RetirementReason}",
            cancellationToken: cancellationToken);
        return Ok(new { success = true, message = $"Asset {asset.AssetNumber} has been retired." });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteAsset(string id, CancellationToken cancellationToken)
    {
        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == id && item.PlantId == PlantScope.PlantId && !item.IsDeleted, cancellationToken);
        if (asset is null)
            return NotFound(new { error = "Asset not found." });

        asset.IsDeleted = true;
        asset.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        await activity.LogAsync(userId, User.Identity?.Name ?? userId, "ASSET_DELETED", "Asset", id, asset.AssetNumber,
            previousValues: new { status = asset.Status },
            newValues: new { is_deleted = true },
            remarks: $"Asset {asset.AssetNumber} was deleted by an administrator.",
            cancellationToken: cancellationToken);
        return Ok(new { success = true, message = $"Asset {asset.AssetNumber} was deleted." });
    }

    private IQueryable<Asset> ChennaiAssets() =>
        AssetCategoryAccess.ScopeAssets(
            db.Assets.Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted),
            User,
            db);

    private static string? NormalizeOptionalId(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private async Task<string?> ValidateAssetReferencesAsync(
        string? departmentId,
        string? locationId,
        string? vendorId,
        string? modelId,
        string categoryId,
        CancellationToken cancellationToken)
    {
        if (departmentId is not null &&
            !await db.Departments.AnyAsync(item => item.Id == departmentId && item.PlantId == PlantScope.PlantId, cancellationToken))
            return "Department is not available in Chennai Plant.";
        if (locationId is not null &&
            !await db.Locations.AnyAsync(item => item.Id == locationId && item.PlantId == PlantScope.PlantId, cancellationToken))
            return "Location is not available in Chennai Plant.";
        if (vendorId is not null && !await db.Vendors.AnyAsync(item => item.Id == vendorId, cancellationToken))
            return "Vendor was not found.";
        if (modelId is not null &&
            !await db.AssetModels.AnyAsync(item => item.Id == modelId && item.CategoryId == categoryId, cancellationToken))
            return "Model does not belong to the selected asset category.";
        return null;
    }

    private async Task<string> NextAssetNumberAsync(string prefix, CancellationToken cancellationToken)
    {
        var existingNumbers = await db.Assets
            .Where(asset => asset.AssetNumber.StartsWith($"{prefix}-"))
            .Select(asset => asset.AssetNumber)
            .ToListAsync(cancellationToken);
        var next = existingNumbers.Select(number =>
        {
            var suffix = number.Split('-').Last();
            return int.TryParse(suffix, out var value) ? value : 0;
        }).DefaultIfEmpty(0).Max() + 1;
        string candidate;
        do
        {
            candidate = $"{prefix}-{next++:D5}";
        } while (existingNumbers.Contains(candidate, StringComparer.OrdinalIgnoreCase));
        return candidate;
    }

    private static string EscapeCsv(string? value)
    {
        value ??= string.Empty;
        return $"\"{value.Replace("\"", "\"\"")}\"";
    }

    private static bool HasFilter(string? value) =>
        !string.IsNullOrWhiteSpace(value) && !value.Equals("all", StringComparison.OrdinalIgnoreCase);

    private static string CleanLookupValue(string value)
    {
        var query = value.Trim();
        var marker = query.IndexOf("asset/", StringComparison.OrdinalIgnoreCase);
        if (marker >= 0)
        {
            query = query[(marker + "asset/".Length)..].Split('/')[0].Split('?')[0];
        }
        else if (query.Contains("://", StringComparison.Ordinal))
        {
            query = query.Split('/').Last();
        }
        return query;
    }

    private IQueryable<AssetResponse> SelectAssets(IQueryable<Asset> assets) =>
        assets.Select(asset => new AssetResponse
        {
            Id = asset.Id,
            AssetNumber = asset.AssetNumber,
            SerialNumber = asset.SerialNumber,
            Barcode = asset.Barcode,
            Name = asset.Name,
            CategoryId = asset.CategoryId,
            ModelId = asset.ModelId,
            Brand = asset.Brand,
            Model = asset.Model,
            PlantId = asset.PlantId,
            DepartmentId = asset.DepartmentId,
            LocationId = asset.LocationId,
            Status = asset.Status,
            Condition = asset.Condition,
            PurchaseDate = asset.PurchaseDate,
            PurchaseCost = asset.PurchaseCost,
            VendorId = asset.VendorId,
            PoNumber = asset.PoNumber,
            InvoiceNumber = asset.InvoiceNumber,
            WarrantyStart = asset.WarrantyStart,
            WarrantyExpiry = asset.WarrantyExpiry,
            AmcDetails = asset.AmcDetails,
            AssignedToEmployeeId = asset.AssignedToEmployeeId,
            AssignedDate = asset.AssignedDate,
            CurrentCustodian = asset.CurrentCustodian,
            ImageUrl = asset.ImageUrl,
            Description = asset.Description,
            QrCodeData = asset.QrCodeData,
            CreatedAt = asset.CreatedAt,
            UpdatedAt = asset.UpdatedAt,
            CategoryName = asset.Category.Name,
            CategoryType = asset.Category.Type,
            CategoryIcon = asset.Category.Icon,
            PlantName = asset.Plant.Name,
            PlantCode = asset.Plant.Code,
            LocationBuilding = asset.Location == null ? null : asset.Location.Building,
            LocationFloor = asset.Location == null ? null : asset.Location.Floor,
            LocationRoom = asset.Location == null ? null : asset.Location.Room,
            LocationRack = asset.Location == null ? null : asset.Location.Rack,
            AssignedEmployeeName = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.FullName).FirstOrDefault(),
            AssignedEmployeeCode = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.EmployeeId).FirstOrDefault(),
            AssignedEmployeeDept = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.Department).FirstOrDefault(),
            AssignedEmployeeEmail = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.Email).FirstOrDefault(),
            AssignedEmployeePhone = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.Phone).FirstOrDefault(),
            VendorName = asset.Vendor == null ? null : asset.Vendor.Name,
            VendorEmail = asset.Vendor == null ? null : asset.Vendor.Email,
            VendorPhone = asset.Vendor == null ? null : asset.Vendor.Phone,
            CustomSpecsJson = asset.AssetSpecification == null ? null : asset.AssetSpecification.CustomSpecsJson
        });

    public sealed class AssetResponse
    {
        public string Id { get; init; } = "";
        public string AssetNumber { get; init; } = "";
        public string? SerialNumber { get; init; }
        public string? Barcode { get; init; }
        public string Name { get; init; } = "";
        public string CategoryId { get; init; } = "";
        public string? ModelId { get; init; }
        public string Brand { get; init; } = "";
        public string Model { get; init; } = "";
        public string PlantId { get; init; } = "";
        public string? DepartmentId { get; init; }
        public string? LocationId { get; init; }
        public string Status { get; init; } = "";
        public string Condition { get; init; } = "";
        public DateOnly? PurchaseDate { get; init; }
        public decimal? PurchaseCost { get; init; }
        public string? VendorId { get; init; }
        public string? PoNumber { get; init; }
        public string? InvoiceNumber { get; init; }
        public DateOnly? WarrantyStart { get; init; }
        public DateOnly? WarrantyExpiry { get; init; }
        public string? AmcDetails { get; init; }
        public string? AssignedToEmployeeId { get; init; }
        public DateOnly? AssignedDate { get; init; }
        public string? CurrentCustodian { get; init; }
        public string? ImageUrl { get; init; }
        public string? Description { get; init; }
        public string? QrCodeData { get; init; }
        public DateTime CreatedAt { get; init; }
        public DateTime UpdatedAt { get; init; }
        public string CategoryName { get; init; } = "";
        public string CategoryType { get; init; } = "";
        public string? CategoryIcon { get; init; }
        public string PlantName { get; init; } = "";
        public string PlantCode { get; init; } = "";
        public string? LocationBuilding { get; init; }
        public string? LocationFloor { get; init; }
        public string? LocationRoom { get; init; }
        public string? LocationRack { get; init; }
        public string? AssignedEmployeeName { get; init; }
        public string? AssignedEmployeeCode { get; init; }
        public string? AssignedEmployeeDept { get; init; }
        public string? AssignedEmployeeEmail { get; init; }
        public string? AssignedEmployeePhone { get; init; }
        public string? VendorName { get; init; }
        public string? VendorEmail { get; init; }
        public string? VendorPhone { get; init; }
        public string? CustomSpecsJson { get; init; }
    }

    public sealed record CreateAssetBody(
        string? Name, string? CategoryId, string? ModelId, string? Brand, string? Model,
        string? PlantId, string? DepartmentId, string? LocationId, string? Condition,
        DateOnly? PurchaseDate, decimal? PurchaseCost, string? VendorId, string? PoNumber,
        string? InvoiceNumber, DateOnly? WarrantyStart, DateOnly? WarrantyExpiry,
        string? AmcDetails, string? SerialNumber, string? Barcode, string? Description,
        string? ImageUrl, string? CustomSpecsJson, string? DashboardLocationId);

    public sealed record UpdateAssetBody(
        string? Name, string? PlantId, string? DepartmentId, string? LocationId, string? Condition,
        DateOnly? PurchaseDate, decimal? PurchaseCost, string? VendorId, string? PoNumber,
        string? InvoiceNumber, DateOnly? WarrantyStart, DateOnly? WarrantyExpiry,
        string? AmcDetails, string? SerialNumber, string? Barcode, string? Description,
        string? ImageUrl, string? CustomSpecsJson);

    public sealed record RetireAssetBody(
        string? RetirementReason, DateOnly? RetirementDate, string? AssetCondition,
        bool DataWipingConfirmed, string? DisposalMethod, decimal? ScrapValue,
        string? DisposalVendor, string? Remarks);

    private static Dictionary<string, JsonElement> ParseSpecificationValues(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return new Dictionary<string, JsonElement>(StringComparer.Ordinal);
        return JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(json)
            ?? new Dictionary<string, JsonElement>(StringComparer.Ordinal);
    }

    private static string FormatSpecificationValue(JsonElement value) =>
        value.ValueKind switch
        {
            JsonValueKind.String => value.GetString() ?? "",
            JsonValueKind.Null => "",
            _ => value.ToString()
        };
}
