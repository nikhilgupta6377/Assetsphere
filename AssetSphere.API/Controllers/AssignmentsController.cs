using System.Security.Claims;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/assignments")]
[Authorize]
public sealed class AssignmentsController(ApplicationDbContext db, IActivityService activity) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAssignments(
        [FromQuery] string? status,
        [FromQuery(Name = "employee_id")] string? employeeId,
        [FromQuery(Name = "asset_id")] string? assetId,
        CancellationToken cancellationToken)
    {
        var query = db.AssetAssignments.Where(item =>
            item.PlantId == PlantScope.PlantId && item.Asset.PlantId == PlantScope.PlantId);
        if (User.IsInRole("Employee"))
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var email = User.FindFirstValue(ClaimTypes.Email);
            query = query.Where(item => item.Employee.Email == email || item.EmployeeId == userId);
        }
        if (Filter(status))
            query = query.Where(item => item.Status == status);
        if (Filter(employeeId))
            query = query.Where(item => item.EmployeeId == employeeId);
        if (Filter(assetId))
            query = query.Where(item => item.AssetId == assetId);

        var assignments = await query.OrderByDescending(item => item.AssignmentDate)
            .ThenByDescending(item => item.CreatedAt)
            .Select(item => new
            {
                item.Id, item.AssetId, item.EmployeeId, item.PlantId, item.DepartmentId,
                item.AssignmentDate, item.ExpectedReturnDate, item.ActualReturnDate, item.AssignmentType,
                item.HandoverRemarks, item.AssignedByUserId, item.ReturnCondition, item.ReturnRemarks,
                item.ReceivedByUserId, item.Status, item.CreatedAt,
                asset_number = item.Asset.AssetNumber,
                asset_name = item.Asset.Name,
                asset_brand = item.Asset.Brand,
                asset_model = item.Asset.Model,
                item.Asset.SerialNumber,
                category_name = item.Asset.Category.Name,
                employee_name = item.Employee.FullName,
                employee_code = item.Employee.EmployeeId,
                employee_dept = item.Employee.Department,
                employee_email = item.Employee.Email,
                plant_name = item.Plant.Name,
                assigned_by_name = db.Users.Where(user => user.Id == item.AssignedByUserId).Select(user => user.FullName).FirstOrDefault(),
                received_by_name = item.ReceivedByUserId == null ? null :
                    db.Users.Where(user => user.Id == item.ReceivedByUserId).Select(user => user.FullName).FirstOrDefault()
            }).ToListAsync(cancellationToken);
        return Ok(new { assignments });
    }

    
[HttpPost]
[Authorize(Roles = "Super Admin,IT Administrator,IT Engineer,Store Manager")]
public async Task<IActionResult> CreateAssignment(
    [FromBody] CreateAssignmentBody body,
    CancellationToken cancellationToken)
{
    if (string.IsNullOrWhiteSpace(body.AssetId) ||
        string.IsNullOrWhiteSpace(body.EmployeeId))
    {
        return BadRequest(new { error = "Asset and Employee are required." });
    }

    var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException(
            "Authenticated user identifier is missing.");

    var id = $"asgn-{Guid.NewGuid():N}";
    Asset? assignedAsset = null;
    Employee? assignedEmployee = null;

    var strategy = db.Database.CreateExecutionStrategy();

    IActionResult? failure = await strategy.ExecuteAsync<IActionResult?>(
        async () =>
        {
            await using var transaction =
                await db.Database.BeginTransactionAsync(cancellationToken);

            var asset = await db.Assets.FirstOrDefaultAsync(item =>
                item.Id == body.AssetId &&
                item.PlantId == PlantScope.PlantId &&
                !item.IsDeleted,
                cancellationToken);

            if (asset is null)
            {
                return BadRequest(new {
                    error = "Asset not found in Chennai Plant."
                });
            }

            if (asset.Status != "Available")
            {
                return BadRequest(new {
                    error = $"Asset {asset.AssetNumber} cannot be assigned because its current status is '{asset.Status}'."
                });
            }

            var employee = await db.Employees.FirstOrDefaultAsync(item =>
                item.Id == body.EmployeeId &&
                item.PlantId == PlantScope.PlantId,
                cancellationToken);

            if (employee is null)
            {
                return BadRequest(new {
                    error = "Employee not found in Chennai Plant."
                });
            }

            var now = DateTime.UtcNow;
            var today = DateOnly.FromDateTime(now);

            asset.Status = "Assigned";
            asset.AssignedToEmployeeId = employee.Id;
            asset.CurrentCustodian = employee.FullName;
            asset.AssignedDate = today;
            asset.UpdatedAt = now;

            db.AssetAssignments.Add(new AssetAssignment
            {
                Id = id,
                AssetId = asset.Id,
                EmployeeId = employee.Id,
                PlantId = PlantScope.PlantId,
                DepartmentId = asset.DepartmentId,
                AssignmentDate = today,
                ExpectedReturnDate = body.ExpectedReturnDate,
                AssignmentType = body.AssignmentType ?? "Permanent",
                HandoverRemarks = body.HandoverRemarks
                    ?? "Direct handover by IT team",
                AssignedByUserId = userId,
                Status = "Active",
                CreatedAt = now
            });

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            assignedAsset = asset;
            assignedEmployee = employee;

            return null;
        });

    if (failure is not null)
        return failure;

    await activity.LogAsync(
        userId,
        User.Identity?.Name ?? userId,
        "ASSET_ASSIGNED",
        "Asset",
        assignedAsset!.Id,
        assignedAsset.AssetNumber,
        previousValues: new { status = "Available" },
        newValues: new {
            status = "Assigned",
            custodian = assignedEmployee!.FullName,
            type = body.AssignmentType ?? "Permanent"
        },
        remarks: $"Assigned to {assignedEmployee.FullName} ({assignedEmployee.EmployeeId})",
        cancellationToken: cancellationToken);

    await activity.NotifyAsync(
        null,
        "Asset Assigned",
        $"{assignedAsset.AssetNumber} ({assignedAsset.Brand} {assignedAsset.Model}) assigned to {assignedEmployee.FullName}",
        "info",
        $"/inventory/{assignedAsset.Id}",
        cancellationToken);

    return StatusCode(
        StatusCodes.Status201Created,
        new { success = true, assignment_id = id });
}


    
[HttpPost("{id}/return")]
[Authorize(Roles = "Super Admin,IT Administrator,IT Engineer,Store Manager,Employee")]
public async Task<IActionResult> ReturnAssignment(
    string id,
    [FromBody] ReturnAssignmentBody body,
    CancellationToken cancellationToken)
{
    var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException(
            "Authenticated user identifier is missing.");

    Asset? returnedAsset = null;
    string? employeeName = null;
    string? previousStatus = null;
    string? newStatus = null;
    string? conditionForLog = null;

    var strategy = db.Database.CreateExecutionStrategy();

    var failure = await strategy.ExecuteAsync<IActionResult?>(
        async () =>
        {
            await using var transaction =
                await db.Database.BeginTransactionAsync(cancellationToken);

            
    var assignment = await db.AssetAssignments
        .Include(item => item.Asset)
        .Include(item => item.Employee)
        .FirstOrDefaultAsync(item =>
            item.Id == id &&
            item.PlantId == PlantScope.PlantId &&
            item.Asset.PlantId == PlantScope.PlantId,
            cancellationToken);


            if (assignment is null)
                return NotFound(new { error = "Assignment record not found" });

            if (assignment.Status == "Returned")
                return BadRequest(new {
                    error = "This asset has already been marked as returned."
                });

            if (User.IsInRole("Employee"))
            {
                var email = User.FindFirstValue(ClaimTypes.Email);

                if (assignment.Employee is null || assignment.Employee.Email != email)
                    return NotFound(new {
                        error = "Assignment record not found"
                    });
            }

            var locationId = body.ReturnToLocationId;

            if (locationId is not null &&
                !await db.Locations.AnyAsync(item =>
                    item.Id == locationId &&
                    item.PlantId == PlantScope.PlantId,
                    cancellationToken))
            {
                return BadRequest(new {
                    error = "Return location is not available in Chennai Plant."
                });
            }

            var condition = body.ReturnCondition ?? "Good";

            var assetStatus = condition is "Needs Repair" or "Fair" or "Poor"
                ? "Under Maintenance"
                : condition == "Damaged" ? "Damaged" : "Available";

            assignment.Status = "Returned";
            assignment.ActualReturnDate =
                DateOnly.FromDateTime(DateTime.UtcNow);
            assignment.ReturnCondition = condition;
            assignment.ReturnRemarks = body.ReturnRemarks
                ?? "Returned and verified by IT support";
            assignment.ReceivedByUserId = userId;

            var asset = assignment.Asset;
            if (asset is null)
            {
                return BadRequest(new {
                    error = "The asset linked to this assignment could not be found."
                });
            }

if (assignment.Employee is null)
{
    return BadRequest(new {
        error = "The employee linked to this assignment could not be found."
    });
}

var employee = assignment.Employee;
var returnedEmployeeName = employee.FullName;

            asset.Status = assetStatus;
            asset.Condition = condition == "Needs Repair" ? "Fair" : condition;
            asset.AssignedToEmployeeId = null;
            asset.CurrentCustodian = null;
            asset.LocationId = locationId ?? asset.LocationId;
            asset.UpdatedAt = DateTime.UtcNow;

            if (assetStatus == "Under Maintenance")
            {
                var year = DateTime.UtcNow.Year;

                var count = await db.MaintenanceTickets.CountAsync(ticket =>
                    ticket.TicketNumber.StartsWith($"TKT-{year}-"),
                    cancellationToken);

                db.MaintenanceTickets.Add(new MaintenanceTicket
                {
                    Id = $"maint-{Guid.NewGuid():N}",
                    TicketNumber = $"TKT-{year}-{count + 1001:D5}",
                    AssetId = asset.Id,
                    ReportedByUserId = userId,
                    ProblemDescription =
                        $"Automated ticket generated on asset return. Issue reported: {body.ReturnRemarks ?? "Needs repair inspection"}",
                    Priority = "Medium",
                    ReportedDate = DateOnly.FromDateTime(DateTime.UtcNow),
                    Status = "Open",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                });
            }

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            returnedAsset = asset;
            employeeName = returnedEmployeeName;
            previousStatus = "Assigned";
            newStatus = assetStatus;
            conditionForLog = condition;

            return null;
        });

    if (failure is not null)
        return failure;

    await activity.LogAsync(
        userId,
        User.Identity?.Name ?? userId,
        "ASSET_RETURNED",
        "Asset",
        returnedAsset!.Id,
        returnedAsset.AssetNumber,
        previousValues: new {
            status = previousStatus,
            custodian = employeeName
        },
        newValues: new {
            status = newStatus,
            condition = conditionForLog
        },
        remarks: $"Returned by {employeeName}. Condition: {conditionForLog}. Notes: {body.ReturnRemarks ?? "None"}",
        cancellationToken: cancellationToken);

    await activity.NotifyAsync(
        null,
        "Asset Returned & Restocked",
        $"{returnedAsset.AssetNumber} was returned by {employeeName}. Status: {newStatus}",
        "info",
        $"/inventory/{returnedAsset.Id}",
        cancellationToken);

    return Ok(new {
        success = true,
        message = "Asset successfully returned and status updated."
    });
}

    private static bool Filter(string? value) =>
        !string.IsNullOrWhiteSpace(value) && !value.Equals("all", StringComparison.OrdinalIgnoreCase);

    public sealed record CreateAssignmentBody(string? AssetId, string? EmployeeId, string? AssignmentType, DateOnly? ExpectedReturnDate, string? HandoverRemarks);
    public sealed record ReturnAssignmentBody(string? ReturnCondition, string? ReturnRemarks, string? ReturnToLocationId);
}
