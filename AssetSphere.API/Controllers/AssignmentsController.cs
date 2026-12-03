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
public sealed class AssignmentsController(
    ApplicationDbContext db,
    IActivityService activity,
    MaintenanceTicketNumberService ticketNumbers,
    MaintenanceTicketEmailService ticketEmail,
    MaintenanceApprovalLinkService approvalLinks,
    ILogger<AssignmentsController> logger) : ControllerBase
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
        if (User.IsInRole("IT Manager"))
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            query = query.Where(item => userId != null &&
                db.UserAssetCategories.Any(assignment =>
                    assignment.UserId == userId && assignment.CategoryId == item.Asset.CategoryId));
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

    [HttpGet("employee-lookup")]
    public async Task<IActionResult> LookupEmployee(
        [FromQuery(Name = "employee_id")] string? employeeId,
        CancellationToken cancellationToken)
    {
        var lookup = employeeId?.Trim();
        if (string.IsNullOrWhiteSpace(lookup))
            return BadRequest(new { error = "Employee ID is required." });

        var employee = await db.Employees
            .Where(item => item.PlantId == PlantScope.PlantId &&
                (item.Id == lookup || item.EmployeeId.ToLower() == lookup.ToLower()))
            .Select(item => new { item.Id, employee_id = item.EmployeeId, full_name = item.FullName })
            .FirstOrDefaultAsync(cancellationToken);
        return Ok(new { employee });
    }

    [HttpPost]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> CreateAssignment([FromBody] CreateAssignmentBody body, CancellationToken cancellationToken)
    {
        var assetId = body.AssetId?.Trim();
        var employeeLookup = body.EmployeeId?.Trim();
        var employeeName = body.EmployeeName?.Trim();
        if (string.IsNullOrWhiteSpace(assetId) || string.IsNullOrWhiteSpace(employeeLookup))
            return BadRequest(new { error = "Asset and Employee ID are required." });
        if (employeeLookup.Length > 50 || (employeeName?.Length ?? 0) > 150)
            return BadRequest(new { error = "Employee ID or name exceeds the maximum allowed length." });
        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == assetId && item.PlantId == PlantScope.PlantId && !item.IsDeleted, cancellationToken);
        if (asset is null)
            return BadRequest(new { error = "Asset not found in Chennai Plant." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, asset.CategoryId, cancellationToken))
            return NotFound(new { error = "Asset not found in Chennai Plant." });
        if (asset.Status != "Available")
            return BadRequest(new { error = $"Asset {asset.AssetNumber} cannot be assigned because its current status is '{asset.Status}'." });
        AssetDashboardField? dashboardLocation;
        if (!string.IsNullOrWhiteSpace(body.DashboardLocationId))
        {
            dashboardLocation = await db.AssetDashboardFields.FirstOrDefaultAsync(location =>
                location.Id == body.DashboardLocationId &&
                location.CategoryId == asset.CategoryId &&
                location.DashboardStatus == "Assigned",
                cancellationToken);
            if (dashboardLocation is null)
                return BadRequest(new { error = "The selected location must be an Assets In Use location for this asset category." });
        }
        else
        {
            var availableDashboardLocations = await db.AssetDashboardFields
                .Where(location =>
                    location.CategoryId == asset.CategoryId &&
                    location.DashboardStatus == "Assigned")
                .OrderBy(location => location.Name)
                .Take(2)
                .ToListAsync(cancellationToken);
            if (availableDashboardLocations.Count == 0)
                return BadRequest(new { error = "Create an Assets In Use location for this asset category before assigning it." });
            if (availableDashboardLocations.Count > 1)
                return BadRequest(new { error = "Select an Assets In Use location for this asset category." });
            dashboardLocation = availableDashboardLocations[0];
        }
        var employee = await db.Employees.FirstOrDefaultAsync(item =>
            item.PlantId == PlantScope.PlantId &&
            (item.Id == employeeLookup || item.EmployeeId.ToLower() == employeeLookup.ToLower()),
            cancellationToken);
        if (employee is null)
        {
            if (await db.Employees.AnyAsync(item =>
                    item.EmployeeId.ToLower() == employeeLookup.ToLower(), cancellationToken))
                return Conflict(new { error = "This employee ID is already registered in another plant." });
            if (string.IsNullOrWhiteSpace(employeeName))
                return BadRequest(new { error = "Employee was not found. Enter the employee name to add them during assignment." });

            employee = new Employee
            {
                Id = $"emp-{Guid.NewGuid():N}",
                EmployeeId = employeeLookup.ToUpperInvariant(),
                FullName = employeeName,
                Email = null,
                Department = null,
                PlantId = PlantScope.PlantId,
                Designation = null,
                Status = "Active"
            };
            db.Employees.Add(employee);
        }
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        var id = $"asgn-{Guid.NewGuid():N}";
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        asset.Status = "Assigned";
        asset.DashboardLocationId = dashboardLocation.Id;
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
            HandoverRemarks = body.HandoverRemarks ?? "Direct handover by IT team",
            AssignedByUserId = userId,
            Status = "Active",
            CreatedAt = now
        });
        await db.SaveChangesAsync(cancellationToken);
        var warnings = new List<string>();
        try
        {
            await activity.LogAsync(userId, User.Identity?.Name ?? userId, "ASSET_ASSIGNED",
                "Asset", asset.Id, asset.AssetNumber,
                previousValues: new { status = "Available" },
                newValues: new { status = "Assigned", custodian = employee.FullName, type = body.AssignmentType ?? "Permanent" },
                remarks: $"Assigned to {employee.FullName} ({employee.EmployeeId})",
                cancellationToken: cancellationToken);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Asset {AssetId} was assigned, but its activity log could not be recorded.", asset.Id);
            warnings.Add("The asset was assigned, but its activity log could not be recorded.");
        }

        try
        {
            await activity.NotifyAsync(null, "Asset Assigned",
                $"{asset.AssetNumber} ({asset.Brand} {asset.Model}) assigned to {employee.FullName}",
                "info", $"/inventory/{asset.Id}", cancellationToken);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Asset {AssetId} was assigned, but its notification could not be created.", asset.Id);
            warnings.Add("The asset was assigned, but its notification could not be created.");
        }

        return StatusCode(StatusCodes.Status201Created, new
        {
            success = true,
            assignment_id = id,
            employee_name = employee.FullName,
            employee_id = employee.EmployeeId,
            warnings
        });
    }

    [HttpPost("assets/{assetId}/reassign")]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> ReassignAsset(
        string assetId,
        [FromBody] ReassignAssetBody body,
        CancellationToken cancellationToken)
    {
        var employeeLookup = body.EmployeeId?.Trim();
        var employeeName = body.EmployeeName?.Trim();
        var handoverRemarks = body.HandoverRemarks?.Trim();
        if (string.IsNullOrWhiteSpace(employeeLookup) ||
            string.IsNullOrWhiteSpace(body.DashboardLocationId))
            return BadRequest(new { error = "Employee ID and destination Assets In Use location are required." });
        if (employeeLookup.Length > 50 || (employeeName?.Length ?? 0) > 150 ||
            (handoverRemarks?.Length ?? 0) > 2000)
            return BadRequest(new { error = "Employee ID, name, or handover remarks exceed the maximum allowed length." });

        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == assetId && item.PlantId == PlantScope.PlantId && !item.IsDeleted,
            cancellationToken);
        if (asset is null || !await AssetCategoryAccess.CanAccessCategoryAsync(db, User, asset.CategoryId, cancellationToken))
            return NotFound(new { error = "Asset not found." });
        if (asset.Status != "Assigned")
            return Conflict(new { error = "Only an asset that is currently in use can be moved to another employee." });

        var destination = await db.AssetDashboardFields.FirstOrDefaultAsync(location =>
            location.Id == body.DashboardLocationId &&
            location.CategoryId == asset.CategoryId &&
            location.DashboardStatus == "Assigned",
            cancellationToken);
        if (destination is null)
            return BadRequest(new { error = "The selected location must be an Assets In Use location for this asset category." });

        var activeAssignments = await db.AssetAssignments
            .Include(item => item.Employee)
            .Where(item => item.AssetId == asset.Id &&
                item.PlantId == PlantScope.PlantId &&
                item.Status == "Active")
            .OrderByDescending(item => item.AssignmentDate)
            .ThenByDescending(item => item.CreatedAt)
            .Take(2)
            .ToListAsync(cancellationToken);
        if (activeAssignments.Count > 1)
            return Conflict(new { error = "The asset has multiple active assignments. Resolve them before moving this asset." });

        var currentAssignment = activeAssignments.SingleOrDefault();
        var currentEmployee = currentAssignment?.Employee;
        if (currentAssignment is not null && asset.AssignedToEmployeeId != currentAssignment.EmployeeId)
            return Conflict(new { error = "The asset's current employee does not match its active assignment record." });
        if (currentEmployee is null && asset.AssignedToEmployeeId is not null)
        {
            currentEmployee = await db.Employees.FirstOrDefaultAsync(item =>
                item.Id == asset.AssignedToEmployeeId && item.PlantId == PlantScope.PlantId,
                cancellationToken);
        }
        if (currentEmployee is null)
            return Conflict(new { error = "The asset's current employee could not be found. Update its assignment before moving it." });

        var employee = await db.Employees.FirstOrDefaultAsync(item =>
            item.PlantId == PlantScope.PlantId &&
            (item.Id == employeeLookup || item.EmployeeId.ToLower() == employeeLookup.ToLower()),
            cancellationToken);
        if (employee is null)
        {
            if (await db.Employees.AnyAsync(item =>
                    item.EmployeeId.ToLower() == employeeLookup.ToLower(), cancellationToken))
                return Conflict(new { error = "This employee ID is already registered in another plant." });
            if (string.IsNullOrWhiteSpace(employeeName))
                return BadRequest(new { error = "Employee was not found. Enter the new employee's name." });

            employee = new Employee
            {
                Id = $"emp-{Guid.NewGuid():N}",
                EmployeeId = employeeLookup.ToUpperInvariant(),
                FullName = employeeName,
                Email = null,
                Department = null,
                PlantId = PlantScope.PlantId,
                Designation = null,
                Status = "Active"
            };
            db.Employees.Add(employee);
        }

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var previousLocationId = asset.DashboardLocationId;
        var sameEmployee = currentEmployee.Id == employee.Id;
        if (sameEmployee && currentAssignment is not null && previousLocationId == destination.Id)
            return BadRequest(new { error = "This asset is already assigned to that employee at this location." });

        asset.DashboardLocationId = destination.Id;
        asset.AssignedToEmployeeId = employee.Id;
        asset.CurrentCustodian = employee.FullName;
        asset.AssignedDate = today;
        asset.UpdatedAt = now;

        if (currentAssignment is not null && !sameEmployee)
        {
            currentAssignment.Status = "Returned";
            currentAssignment.ActualReturnDate = today;
            currentAssignment.ReturnCondition = "Good";
            currentAssignment.ReturnRemarks =
                $"Reassigned to {employee.FullName} ({employee.EmployeeId}). {handoverRemarks}".Trim();
            currentAssignment.ReceivedByUserId = userId;
        }

        if (!sameEmployee || currentAssignment is null)
        {
            db.AssetAssignments.Add(new AssetAssignment
            {
                Id = $"asgn-{Guid.NewGuid():N}",
                AssetId = asset.Id,
                EmployeeId = employee.Id,
                PlantId = PlantScope.PlantId,
                DepartmentId = asset.DepartmentId,
                AssignmentDate = today,
                ExpectedReturnDate = currentAssignment?.ExpectedReturnDate,
                AssignmentType = currentAssignment?.AssignmentType ?? "Permanent",
                HandoverRemarks = handoverRemarks ??
                    $"Moved from {currentEmployee.FullName} ({currentEmployee.EmployeeId}) to {employee.FullName} ({employee.EmployeeId})",
                AssignedByUserId = userId,
                Status = "Active",
                CreatedAt = now
            });
        }

        await db.SaveChangesAsync(cancellationToken);

        var warnings = new List<string>();
        try
        {
            await activity.LogAsync(userId, User.Identity?.Name ?? userId,
                sameEmployee ? "ASSET_LOCATION_CHANGED" : "ASSET_REASSIGNED",
                "Asset", asset.Id, asset.AssetNumber,
                previousValues: new
                {
                    employee_name = currentEmployee.FullName,
                    employee_id = currentEmployee.EmployeeId,
                    dashboard_location_id = previousLocationId
                },
                newValues: new
                {
                    employee_name = employee.FullName,
                    employee_id = employee.EmployeeId,
                    dashboard_location_id = destination.Id
                },
                remarks: sameEmployee
                    ? $"Moved within Assets In Use to {destination.Name}."
                    : $"Reassigned from {currentEmployee.FullName} ({currentEmployee.EmployeeId}) to {employee.FullName} ({employee.EmployeeId}).",
                cancellationToken: cancellationToken);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Asset {AssetId} was moved, but its activity log could not be recorded.", asset.Id);
            warnings.Add("The asset was moved, but its activity log could not be recorded.");
        }

        return Ok(new
        {
            success = true,
            employee_name = employee.FullName,
            employee_id = employee.EmployeeId,
            dashboard_location_id = destination.Id,
            warnings
        });
    }

    [HttpPost("{id}/return")]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> ReturnAssignment(string id, [FromBody] ReturnAssignmentBody body, CancellationToken cancellationToken)
    {
        var assignment = await db.AssetAssignments
            .Include(item => item.Asset)
            .Include(item => item.Employee)
            .FirstOrDefaultAsync(item =>
                item.Id == id && item.PlantId == PlantScope.PlantId && item.Asset.PlantId == PlantScope.PlantId,
                cancellationToken);
        if (assignment is null)
            return NotFound(new { error = "Assignment record not found" });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, assignment.Asset.CategoryId, cancellationToken))
            return NotFound(new { error = "Assignment record not found" });
        if (assignment.Status == "Returned")
            return BadRequest(new { error = "This asset has already been marked as returned." });
        var locationId = body.ReturnToLocationId;
        if (locationId is not null &&
            !await db.Locations.AnyAsync(item => item.Id == locationId && item.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "Return location is not available in Chennai Plant." });

        var condition = body.ReturnCondition ?? "Good";
        var newStatus = condition is "Needs Repair" or "Fair" or "Poor"
            ? "Under Maintenance"
            : condition == "Damaged" ? "Damaged" : "Available";
        AssetDashboardField? availableDashboardLocation = null;
        if (newStatus == "Available")
        {
            if (!string.IsNullOrWhiteSpace(body.DashboardLocationId))
            {
                availableDashboardLocation = await db.AssetDashboardFields.FirstOrDefaultAsync(location =>
                    location.Id == body.DashboardLocationId &&
                    location.CategoryId == assignment.Asset.CategoryId &&
                    location.DashboardStatus == "Available",
                    cancellationToken);
                if (availableDashboardLocation is null)
                    return BadRequest(new { error = "The selected location must be an Available Stock location for this asset category." });
            }
            else
            {
                var categoryLocations = await db.AssetDashboardFields
                    .Where(location =>
                        location.CategoryId == assignment.Asset.CategoryId &&
                        location.DashboardStatus == "Available")
                    .OrderBy(location => location.Name)
                    .Take(2)
                    .ToListAsync(cancellationToken);
                if (categoryLocations.Count == 1)
                    availableDashboardLocation = categoryLocations[0];
            }
        }
        else if (!string.IsNullOrWhiteSpace(body.DashboardLocationId))
        {
            return BadRequest(new { error = "A dashboard location can only be selected when returning an asset to Available Stock." });
        }

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        assignment.Status = "Returned";
        assignment.ActualReturnDate = DateOnly.FromDateTime(DateTime.UtcNow);
        assignment.ReturnCondition = condition;
        assignment.ReturnRemarks = body.ReturnRemarks ?? "Returned and verified by IT support";
        assignment.ReceivedByUserId = userId;
        var asset = assignment.Asset;
        asset.Status = newStatus;
        asset.Condition = condition == "Needs Repair" ? "Fair" : condition;
        asset.AssignedToEmployeeId = null;
        asset.CurrentCustodian = null;
        asset.LocationId = locationId ?? asset.LocationId;
        asset.DashboardLocationId = availableDashboardLocation?.Id;
        asset.UpdatedAt = DateTime.UtcNow;
        string? maintenanceTicketNumber = null;
        string? approverEmail = null;
        string? maintenanceProblem = null;
        string? approvalLinkUrl = null;
        if (newStatus == "Under Maintenance")
        {
            var approvalSetting = await db.MaintenanceApprovalSettings
                .FirstOrDefaultAsync(item => item.PlantId == PlantScope.PlantId, cancellationToken);
            if (approvalSetting is null)
                return Conflict(new { error = "Configure a maintenance approver in Settings before generating a maintenance ticket." });

            var approver = await db.Users
                .Where(item => item.Email != null &&
                    item.Email.ToLower() == approvalSetting.ApproverEmail.ToLower() &&
                    (item.PlantId == PlantScope.PlantId || item.Role == "Admin"))
                .Select(item => new { item.Id, item.Email })
                .FirstOrDefaultAsync(cancellationToken);
            var approverEmployeeExists = await db.Employees.AnyAsync(item =>
                item.Email != null &&
                item.Email.ToLower() == approvalSetting.ApproverEmail.ToLower() &&
                item.PlantId == PlantScope.PlantId &&
                item.Status == "Active",
                cancellationToken);
            if (approver is null && !approverEmployeeExists)
                return Conflict(new { error = "The configured approver must be an active employee in this plant or an assigned portal user. Update the approver in Settings." });

            var ticketId = $"maint-{Guid.NewGuid():N}";
            maintenanceTicketNumber = await ticketNumbers.NextAsync(DateTime.UtcNow.Year, cancellationToken);
            maintenanceProblem = $"Automated ticket generated on asset return. Issue reported: {body.ReturnRemarks ?? "Needs repair inspection"}";
            approverEmail = approvalSetting.ApproverEmail;
            var approvalLink = approvalLinks.Issue(ticketId);
            approvalLinkUrl = approvalLink.Url;
            db.MaintenanceTickets.Add(new MaintenanceTicket
            {
                Id = ticketId,
                TicketNumber = maintenanceTicketNumber,
                AssetId = asset.Id,
                ReportedByUserId = User.FindFirstValue(ClaimTypes.NameIdentifier)!,
                ProblemDescription = maintenanceProblem,
                Priority = "Medium",
                ReportedDate = DateOnly.FromDateTime(DateTime.UtcNow),
                Status = "Open",
                ApprovalStatus = "Pending",
                ApprovalApproverUserId = approver?.Id,
                ApprovalApproverEmail = approverEmail,
                ApprovalTokenHash = approvalLink.TokenHash,
                ApprovalTokenExpiresAt = approvalLink.ExpiresAt,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
            if (approver is not null)
            {
                db.Notifications.Add(new Notification
                {
                    Id = $"notif-{Guid.NewGuid():N}",
                    UserId = approver.Id,
                    Title = "Maintenance Ticket Awaiting Approval",
                    Message = $"{maintenanceTicketNumber}: {asset.AssetNumber} flagged for maintenance (Medium priority)",
                    Type = "warning",
                    Link = $"/maintenance/approval/{ticketId}#plant-chennai",
                    IsRead = false,
                    CreatedAt = DateTime.UtcNow
                });
            }
        }
        await db.SaveChangesAsync(cancellationToken);
        EmailSendResult? emailResult = null;
        if (maintenanceTicketNumber is not null && approverEmail is not null &&
            maintenanceProblem is not null && approvalLinkUrl is not null)
        {
            emailResult = await ticketEmail.SendForApprovalAsync(
                approverEmail,
                maintenanceTicketNumber,
                asset.AssetNumber,
                "Medium",
                maintenanceProblem,
                approvalLinkUrl,
                cancellationToken);
        }
        var warnings = new List<string>();
        try
        {
            await activity.LogAsync(userId, User.Identity?.Name ?? userId, "ASSET_RETURNED",
                "Asset", asset.Id, asset.AssetNumber,
                previousValues: new { status = "Assigned", custodian = assignment.Employee.FullName },
                newValues: new { status = newStatus, condition },
                remarks: $"Returned by {assignment.Employee.FullName}. Condition: {condition}. Notes: {body.ReturnRemarks ?? "None"}",
                cancellationToken: cancellationToken);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Asset {AssetId} was returned, but its activity log could not be recorded.", asset.Id);
            warnings.Add("The asset was returned, but its activity log could not be recorded.");
        }

        try
        {
            await activity.NotifyAsync(null, "Asset Returned & Restocked",
                $"{asset.AssetNumber} was returned by {assignment.Employee.FullName}. Status: {newStatus}",
                "info", $"/inventory/{asset.Id}", cancellationToken);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Asset {AssetId} was returned, but its notification could not be created.", asset.Id);
            warnings.Add("The asset was returned, but its notification could not be created.");
        }

        return Ok(new
        {
            success = true,
            message = "Asset successfully returned and status updated.",
            maintenance_ticket_number = maintenanceTicketNumber,
            approver_email_sent = emailResult?.Succeeded,
            email_message = emailResult?.ErrorMessage,
            warnings
        });
    }

    private static bool Filter(string? value) =>
        !string.IsNullOrWhiteSpace(value) && !value.Equals("all", StringComparison.OrdinalIgnoreCase);

    public sealed record CreateAssignmentBody(
        string? AssetId,
        string? EmployeeId,
        string? EmployeeName,
        string? AssignmentType,
        DateOnly? ExpectedReturnDate,
        string? HandoverRemarks,
        string? DashboardLocationId);
    public sealed record ReassignAssetBody(
        string? EmployeeId,
        string? EmployeeName,
        string? DashboardLocationId,
        string? HandoverRemarks);
    public sealed record ReturnAssignmentBody(
        string? ReturnCondition,
        string? ReturnRemarks,
        string? ReturnToLocationId,
        string? DashboardLocationId);
}
