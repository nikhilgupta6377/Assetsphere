using System.Security.Claims;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/requests")]
[Authorize]
public sealed class RequestsController(ApplicationDbContext db, IActivityService activity) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetRequests(
        [FromQuery] string? status,
        [FromQuery] string? priority,
        [FromQuery(Name = "category_id")] string? categoryId,
        CancellationToken cancellationToken)
    {
        var query = db.AssetRequests.Where(request => request.PlantId == PlantScope.PlantId);
        if (User.IsInRole("IT Manager"))
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            query = query.Where(request => userId != null &&
                db.UserAssetCategories.Any(assignment =>
                    assignment.UserId == userId && assignment.CategoryId == request.CategoryId));
        }
        if (HasFilter(status))
            query = query.Where(request => request.Status == status);
        if (HasFilter(priority))
            query = query.Where(request => request.Priority == priority);
        if (HasFilter(categoryId))
            query = query.Where(request => request.CategoryId == categoryId);

        var requests = await SelectRequests(query
                .OrderBy(request => request.Status == "Requested" ? 1 :
                    request.Status == "Under Review" ? 2 :
                    request.Status == "Approved" ? 3 :
                    request.Status == "Reserved" ? 4 :
                    request.Status == "Allocated" ? 5 :
                    request.Status == "Completed" ? 6 :
                    request.Status == "Rejected" ? 7 : 8)
                .ThenByDescending(request => request.CreatedAt))
            .ToListAsync(cancellationToken);
        return Ok(new { requests });
    }

    [HttpGet("availability-summary")]
    public async Task<IActionResult> GetAvailability(
        [FromQuery(Name = "category_id")] string? categoryId,
        CancellationToken cancellationToken)
    {
        var assets = db.Assets.Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted);
        if (User.IsInRole("IT Manager"))
            assets = AssetCategoryAccess.ScopeAssets(assets, User, db);
        if (HasFilter(categoryId))
            assets = assets.Where(asset => asset.CategoryId == categoryId);
        var summary = await assets.GroupBy(_ => 1).Select(group => new
        {
            total = group.Count(),
            available = group.Count(asset => asset.Status == "Available"),
            assigned = group.Count(asset => asset.Status == "Assigned"),
            reserved = group.Count(asset => asset.Status == "Reserved"),
            under_maintenance = group.Count(asset => asset.Status == "Under Maintenance"),
            damaged = group.Count(asset => asset.Status == "Damaged"),
            retired = group.Count(asset => asset.Status == "Retired")
        }).FirstOrDefaultAsync(cancellationToken);
        return Ok(new
        {
            summary = summary ?? new
            {
                total = 0, available = 0, assigned = 0, reserved = 0,
                under_maintenance = 0, damaged = 0, retired = 0
            }
        });
    }

    [HttpGet("{id}/matching-assets")]
    public async Task<IActionResult> GetMatchingAssets(string id, CancellationToken cancellationToken)
    {
        var request = await db.AssetRequests
            .Where(item => item.PlantId == PlantScope.PlantId && item.Id == id)
            .Select(item => new { item.CategoryId })
            .FirstOrDefaultAsync(cancellationToken);
        if (request is null)
            return NotFound(new { error = "Request not found" });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, request.CategoryId, cancellationToken))
            return NotFound(new { error = "Request not found" });

        var assets = await db.Assets
            .Where(asset => asset.PlantId == PlantScope.PlantId &&
                asset.CategoryId == request.CategoryId &&
                asset.Status == "Available" && !asset.IsDeleted)
            .OrderBy(asset => asset.AssetNumber)
            .Select(asset => new
            {
                asset.Id,
                asset.AssetNumber,
                asset.SerialNumber,
                asset.Name,
                asset.CategoryId,
                asset.Brand,
                asset.Model,
                asset.Status,
                asset.Condition,
                asset.LocationId,
                category_name = asset.Category.Name,
                plant_name = asset.Plant.Name,
                building = asset.Location == null ? null : asset.Location.Building,
                room = asset.Location == null ? null : asset.Location.Room,
                rack = asset.Location == null ? null : asset.Location.Rack,
                custom_specs_json = asset.AssetSpecification == null ? null : asset.AssetSpecification.CustomSpecsJson
            })
            .ToListAsync(cancellationToken);
        return Ok(new { assets });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetRequest(string id, CancellationToken cancellationToken)
    {
        var request = await SelectRequests(db.AssetRequests.Where(item =>
                item.PlantId == PlantScope.PlantId && (item.Id == id || item.RequestNumber == id)))
            .FirstOrDefaultAsync(cancellationToken);
        if (request is null)
            return NotFound(new { error = "Request not found" });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, request.CategoryId, cancellationToken))
            return NotFound(new { error = "Request not found" });
        var allocation = await db.AssetRequestAllocations
            .Where(item => item.RequestId == request.Id && item.Asset.PlantId == PlantScope.PlantId)
            .Select(item => new
            {
                item.Id,
                item.RequestId,
                item.AssetId,
                item.AllocatedByUserId,
                item.AllocatedAt,
                asset_number = item.Asset.AssetNumber,
                asset_name = item.Asset.Name,
                item.Asset.Brand,
                item.Asset.Model,
                item.Asset.SerialNumber,
                allocated_by_name = db.Users.Where(user => user.Id == item.AllocatedByUserId).Select(user => user.FullName).FirstOrDefault()
            })
            .FirstOrDefaultAsync(cancellationToken);
        return Ok(new { request, allocation });
    }

    [HttpPost]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> CreateRequest([FromBody] CreateRequestBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.PlantId) ||
            string.IsNullOrWhiteSpace(body.CategoryId) ||
            string.IsNullOrWhiteSpace(body.Purpose) ||
            body.RequiredDate is null)
            return BadRequest(new { error = "Plant, Asset Category, Purpose, and Required Date are mandatory." });
        if (!body.PlantId.Equals(PlantScope.PlantId, StringComparison.OrdinalIgnoreCase))
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "Only Chennai Plant is available in this system." });
        if (!await db.AssetCategories.AnyAsync(category => category.Id == body.CategoryId, cancellationToken))
            return BadRequest(new { error = "Asset category was not found." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, body.CategoryId, cancellationToken))
            return NotFound(new { error = "Asset category was not found." });
        if (body.DepartmentId is not null &&
            !await db.Departments.AnyAsync(department => department.Id == body.DepartmentId && department.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "Department is not available in Chennai Plant." });

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        var requesterName = body.RequesterName ?? User.Identity?.Name ?? "Unknown";
        var employeeId = body.EmployeeId;
        if (employeeId is not null &&
            !await db.Employees.AnyAsync(employee => employee.Id == employeeId && employee.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "Employee is not available in Chennai Plant." });

        var yearPrefix = $"REQ-{DateTime.UtcNow.Year}-";
        var latest = await db.AssetRequests
            .Where(item => item.PlantId == PlantScope.PlantId && item.RequestNumber.StartsWith(yearPrefix))
            .OrderByDescending(item => item.RequestNumber)
            .Select(item => item.RequestNumber)
            .FirstOrDefaultAsync(cancellationToken);
        var sequence = latest is null || !int.TryParse(latest.Split('-').Last(), out var parsed) ? 1 : parsed + 1;
        var requestNumber = $"{yearPrefix}{sequence:D6}";
        var request = new AssetRequest
        {
            Id = $"req-{Guid.NewGuid():N}",
            RequestNumber = requestNumber,
            RequesterUserId = userId,
            EmployeeId = employeeId,
            RequesterName = requesterName,
            DepartmentId = body.DepartmentId,
            PlantId = PlantScope.PlantId,
            RequiredLocation = body.RequiredLocation,
            CategoryId = body.CategoryId,
            Quantity = Math.Max(1, body.Quantity),
            RequiredDate = body.RequiredDate.Value,
            Specifications = body.Specifications,
            Purpose = body.Purpose.Trim(),
            Priority = body.Priority ?? "Medium",
            Status = "Requested",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        db.AssetRequests.Add(request);
        await db.SaveChangesAsync(cancellationToken);
        await activity.LogAsync(userId, User.Identity?.Name ?? requesterName,
            "REQUEST_SUBMITTED", "Request", request.Id, requestNumber,
            newValues: new { requestNumber, request.Purpose, request.Priority, request.CategoryId, request.PlantId },
            remarks: $"Asset request {requestNumber} created for {request.Purpose}",
            cancellationToken: cancellationToken);
        await activity.NotifyAsync(null, "New Asset Request Submitted",
            $"{requestNumber} submitted by {requesterName} (Priority: {request.Priority})",
            "info", $"/requests/{request.Id}", cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new
        {
            request = new
            {
                request.Id, request.RequestNumber, request.RequesterUserId, request.EmployeeId,
                request.RequesterName, request.DepartmentId, request.PlantId, request.RequiredLocation,
                request.CategoryId, request.Quantity, request.RequiredDate, request.Specifications,
                request.Purpose, request.Priority, request.Status, request.CreatedAt, request.UpdatedAt
            },
            request_number = requestNumber
        });
    }

    [HttpPut("{id}/review")]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> ReviewRequest(string id, [FromBody] ReviewRequestBody body, CancellationToken cancellationToken)
    {
        if (body.Decision is not ("Approve" or "Reject"))
            return BadRequest(new { error = "Decision must be 'Approve' or 'Reject'" });
        if (body.Decision == "Reject" && string.IsNullOrWhiteSpace(body.RejectionRemarks))
            return BadRequest(new { error = "Rejection remarks are required when rejecting a request." });
        var request = await db.AssetRequests.FirstOrDefaultAsync(item =>
            item.Id == id && item.PlantId == PlantScope.PlantId, cancellationToken);
        if (request is null)
            return NotFound(new { error = "Request not found" });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, request.CategoryId, cancellationToken))
            return NotFound(new { error = "Request not found" });
        if (request.Status is not ("Requested" or "Under Review"))
            return BadRequest(new { error = $"Cannot review request in '{request.Status}' status." });

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        request.Status = body.Decision == "Approve" ? "Approved" : "Rejected";
        request.ApprovedByUserId = userId;
        request.ApprovedAt = DateTime.UtcNow;
        request.RejectionRemarks = body.Decision == "Reject" ? body.RejectionRemarks!.Trim() : null;
        request.Remarks = body.Remarks ?? request.Remarks;
        request.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await activity.LogAsync(userId, User.Identity?.Name ?? userId,
            body.Decision == "Approve" ? "REQUEST_APPROVED" : "REQUEST_REJECTED",
            "Request", request.Id, request.RequestNumber,
            newValues: new { request.Status, remarks = body.Decision == "Reject" ? body.RejectionRemarks : body.Remarks },
            remarks: body.Decision == "Approve" ? $"Approved by {User.Identity?.Name}" : $"Rejected: {body.RejectionRemarks}",
            cancellationToken: cancellationToken);
        await activity.NotifyAsync(request.RequesterUserId,
            $"Asset Request {(body.Decision == "Approve" ? "Approved" : "Rejected")}",
            $"{request.RequestNumber} was {request.Status.ToLowerInvariant()} by {User.Identity?.Name}",
            body.Decision == "Approve" ? "success" : "alert",
            $"/requests/{request.Id}", cancellationToken);
        return Ok(new { request = new { request.Id, request.RequestNumber, request.Status, request.ApprovedByUserId, request.ApprovedAt, request.RejectionRemarks, request.Remarks, request.UpdatedAt } });
    }

    [HttpPost("{id}/allocate")]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> AllocateRequest(string id, [FromBody] AllocateRequestBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.AssetId))
            return BadRequest(new { error = "Asset selection is required for allocation." });
        var request = await db.AssetRequests.FirstOrDefaultAsync(item => item.Id == id && item.PlantId == PlantScope.PlantId, cancellationToken);
        if (request is null)
            return NotFound(new { error = "Request not found" });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, request.CategoryId, cancellationToken))
            return NotFound(new { error = "Request not found" });
        if (request.Status is not ("Approved" or "Reserved"))
            return BadRequest(new { error = $"Request must be 'Approved' before allocation. Current status: {request.Status}" });

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == body.AssetId && item.PlantId == PlantScope.PlantId && !item.IsDeleted, cancellationToken);
        if (asset is null)
            return BadRequest(new { error = "Selected asset does not exist in Chennai Plant." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, asset.CategoryId, cancellationToken))
            return NotFound(new { error = "Selected asset does not exist in Chennai Plant." });
        if (asset.Status != "Available" || asset.CategoryId != request.CategoryId)
            return BadRequest(new { error = $"Asset {asset.AssetNumber} is not available for this request." });

        var employeeId = request.EmployeeId;
        var employeeName = request.RequesterName;
        if (employeeId is null)
        {
            var email = await db.Users.Where(user => user.Id == request.RequesterUserId).Select(user => user.Email).FirstOrDefaultAsync(cancellationToken);
            var employee = await db.Employees.FirstOrDefaultAsync(item =>
                item.PlantId == PlantScope.PlantId &&
                (item.Email == email || item.FullName == request.RequesterName), cancellationToken);
            if (employee is null)
                return BadRequest(new { error = "A Chennai employee must be linked to this request before allocating an asset." });
            employeeId = employee.Id;
            employeeName = employee.FullName;
        }
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        asset.Status = "Assigned";
        asset.AssignedToEmployeeId = employeeId;
        asset.AssignedDate = today;
        asset.CurrentCustodian = employeeName;
        asset.UpdatedAt = DateTime.UtcNow;
        db.AssetAssignments.Add(new AssetAssignment
        {
            Id = $"asgn-{Guid.NewGuid():N}",
            AssetId = asset.Id,
            EmployeeId = employeeId,
            PlantId = PlantScope.PlantId,
            DepartmentId = request.DepartmentId,
            AssignmentDate = today,
            ExpectedReturnDate = body.ExpectedReturnDate,
            AssignmentType = "Permanent",
            HandoverRemarks = body.HandoverRemarks ?? $"Allocated against request {request.RequestNumber}",
            AssignedByUserId = userId,
            Status = "Active",
            CreatedAt = DateTime.UtcNow
        });
        db.AssetRequestAllocations.Add(new AssetRequestAllocation
        {
            Id = $"alloc-{Guid.NewGuid():N}",
            RequestId = request.Id,
            AssetId = asset.Id,
            AllocatedByUserId = userId,
            AllocatedAt = DateTime.UtcNow
        });
        request.Status = "Completed";
        request.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await activity.LogAsync(userId, User.Identity?.Name ?? userId, "ASSET_ALLOCATED",
            "Asset", asset.Id, asset.AssetNumber,
            previousValues: new { status = "Available" },
            newValues: new { status = "Assigned", custodian = employeeName, request = request.RequestNumber },
            remarks: $"Physical handover confirmed for {asset.AssetNumber} to {employeeName}",
            cancellationToken: cancellationToken);
        await activity.NotifyAsync(request.RequesterUserId, "Asset Allocated & Ready",
            $"{asset.AssetNumber} ({asset.Brand} {asset.Model}) has been handed over for request {request.RequestNumber}",
            "success", $"/inventory/{asset.Id}", cancellationToken);
        return Ok(new { success = true, message = "Asset successfully allocated and handed over." });
    }

    private IQueryable<RequestView> SelectRequests(IQueryable<AssetRequest> requests) =>
        requests.Select(request => new RequestView
        {
            Id = request.Id,
            RequestNumber = request.RequestNumber,
            RequesterUserId = request.RequesterUserId,
            EmployeeId = request.EmployeeId,
            RequesterName = request.RequesterName,
            DepartmentId = request.DepartmentId,
            PlantId = request.PlantId,
            RequiredLocation = request.RequiredLocation,
            CategoryId = request.CategoryId,
            Quantity = request.Quantity,
            RequiredDate = request.RequiredDate,
            Specifications = request.Specifications,
            Purpose = request.Purpose,
            Priority = request.Priority,
            Status = request.Status,
            RejectionRemarks = request.RejectionRemarks,
            ApprovedByUserId = request.ApprovedByUserId,
            ApprovedAt = request.ApprovedAt,
            Remarks = request.Remarks,
            CreatedAt = request.CreatedAt,
            UpdatedAt = request.UpdatedAt,
            CategoryName = request.Category.Name,
            CategoryType = request.Category.Type,
            CategoryPrefix = request.Category.Prefix,
            PlantName = request.Plant.Name,
            PlantCode = request.Plant.Code,
            DepartmentName = request.DepartmentId == null ? null :
                db.Departments.Where(department => department.Id == request.DepartmentId).Select(department => department.Name).FirstOrDefault(),
            EmployeeName = request.EmployeeId == null ? null :
                db.Employees.Where(employee => employee.Id == request.EmployeeId).Select(employee => employee.FullName).FirstOrDefault(),
            EmployeeCode = request.EmployeeId == null ? null :
                db.Employees.Where(employee => employee.Id == request.EmployeeId).Select(employee => employee.EmployeeId).FirstOrDefault(),
            EmployeeEmail = request.EmployeeId == null ? null :
                db.Employees.Where(employee => employee.Id == request.EmployeeId).Select(employee => employee.Email).FirstOrDefault(),
            EmployeePhone = request.EmployeeId == null ? null :
                db.Employees.Where(employee => employee.Id == request.EmployeeId).Select(employee => employee.Phone).FirstOrDefault(),
            RequesterAccountName = db.Users.Where(user => user.Id == request.RequesterUserId).Select(user => user.FullName).FirstOrDefault(),
            ApprovedByName = request.ApprovedByUserId == null ? null :
                db.Users.Where(user => user.Id == request.ApprovedByUserId).Select(user => user.FullName).FirstOrDefault()
        });

    private static bool HasFilter(string? value) =>
        !string.IsNullOrWhiteSpace(value) && !value.Equals("all", StringComparison.OrdinalIgnoreCase);

    public sealed class RequestView
    {
        public string Id { get; init; } = "";
        public string RequestNumber { get; init; } = "";
        public string RequesterUserId { get; init; } = "";
        public string? EmployeeId { get; init; }
        public string RequesterName { get; init; } = "";
        public string? DepartmentId { get; init; }
        public string PlantId { get; init; } = "";
        public string? RequiredLocation { get; init; }
        public string CategoryId { get; init; } = "";
        public int Quantity { get; init; }
        public DateOnly RequiredDate { get; init; }
        public string? Specifications { get; init; }
        public string Purpose { get; init; } = "";
        public string Priority { get; init; } = "";
        public string Status { get; init; } = "";
        public string? RejectionRemarks { get; init; }
        public string? ApprovedByUserId { get; init; }
        public DateTime? ApprovedAt { get; init; }
        public string? Remarks { get; init; }
        public DateTime CreatedAt { get; init; }
        public DateTime UpdatedAt { get; init; }
        public string CategoryName { get; init; } = "";
        public string CategoryType { get; init; } = "";
        public string CategoryPrefix { get; init; } = "";
        public string PlantName { get; init; } = "";
        public string PlantCode { get; init; } = "";
        public string? DepartmentName { get; init; }
        public string? EmployeeName { get; init; }
        public string? EmployeeCode { get; init; }
        public string? EmployeeEmail { get; init; }
        public string? EmployeePhone { get; init; }
        public string? RequesterAccountName { get; init; }
        public string? ApprovedByName { get; init; }
    }

    public sealed record CreateRequestBody(
        string? EmployeeId,
        string? RequesterName,
        string? DepartmentId,
        string? PlantId,
        string? RequiredLocation,
        string? CategoryId,
        int Quantity,
        DateOnly? RequiredDate,
        string? Specifications,
        string? Purpose,
        string? Priority);

    public sealed record ReviewRequestBody(string Decision, string? Remarks, string? RejectionRemarks);
    public sealed record AllocateRequestBody(string? AssetId, string? HandoverRemarks, DateOnly? ExpectedReturnDate);
}
