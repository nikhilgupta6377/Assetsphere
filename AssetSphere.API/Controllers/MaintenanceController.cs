using System.Security.Claims;
using System.Net.Mail;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/maintenance")]
[Authorize]
public sealed class MaintenanceController(
    ApplicationDbContext db,
    IActivityService activity,
    MaintenanceTicketNumberService ticketNumbers,
    MaintenanceTicketEmailService ticketEmail,
    MaintenanceApprovalLinkService approvalLinks) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetTickets(
        [FromQuery] string? status,
        [FromQuery] string? priority,
        [FromQuery(Name = "asset_id")] string? assetId,
        [FromQuery(Name = "approval_status")] string? approvalStatus,
        CancellationToken cancellationToken)
    {
        var query = db.MaintenanceTickets.Where(ticket => ticket.Asset.PlantId == PlantScope.PlantId);
        if (Filter(status))
            query = query.Where(ticket => ticket.Status == status);
        if (Filter(priority))
            query = query.Where(ticket => ticket.Priority == priority);
        if (Filter(assetId))
            query = query.Where(ticket => ticket.AssetId == assetId);
        if (Filter(approvalStatus))
            query = query.Where(ticket => ticket.ApprovalStatus == approvalStatus);
        var tickets = await query
            .OrderBy(ticket => ticket.Status == "Open" ? 1 :
                ticket.Status == "In Progress" ? 2 :
                ticket.Status == "Waiting for Parts" ? 3 :
                ticket.Status == "Waiting for Vendor" ? 4 :
                ticket.Status == "Resolved" ? 5 : ticket.Status == "Closed" ? 6 : 7)
            .ThenByDescending(ticket => ticket.ReportedDate)
            .Select(ticket => new
            {
                ticket.Id, ticket.TicketNumber, ticket.AssetId, ticket.ReportedByUserId,
                problem_description = ticket.ProblemDescription, ticket.Priority,
                ticket.AssignedTechnicianName, ticket.ReportedDate, ticket.StartDate,
                completion_date = ticket.CompletionDate, ticket.VendorId, ticket.RepairCost,
                ticket.SpareParts, ticket.ResolutionNotes, ticket.Status, ticket.CreatedAt, ticket.UpdatedAt,
                approval_status = ticket.ApprovalStatus,
                approval_approver_user_id = ticket.ApprovalApproverUserId,
                approval_comments = ticket.ApprovalComments,
                approval_decided_at = ticket.ApprovalDecidedAt,
                approval_decision_by = db.Users.Where(user => user.Id == ticket.ApprovalDecisionByUserId)
                    .Select(user => user.FullName).FirstOrDefault() ??
                    db.Employees.Where(employee => employee.Email == ticket.ApprovalDecisionByEmail)
                        .Select(employee => employee.FullName).FirstOrDefault() ??
                    ticket.ApprovalDecisionByEmail,
                asset_number = ticket.Asset.AssetNumber,
                asset_name = ticket.Asset.Name,
                asset_brand = ticket.Asset.Brand,
                asset_model = ticket.Asset.Model,
                serial_number = ticket.Asset.SerialNumber,
                asset_condition = ticket.Asset.Condition,
                category_name = ticket.Asset.Category.Name,
                plant_name = ticket.Asset.Plant.Name,
                plant_code = ticket.Asset.Plant.Code,
                reported_by_name = db.Users.Where(user => user.Id == ticket.ReportedByUserId).Select(user => user.FullName).FirstOrDefault(),
                vendor_name = ticket.Vendor == null ? null : ticket.Vendor.Name
            }).ToListAsync(cancellationToken);
        return Ok(new { tickets });
    }

    [HttpGet("approval-settings")]
    [Authorize(Roles = "Admin,IT Supporter")]
    public async Task<IActionResult> GetApprovalSettings(CancellationToken cancellationToken)
    {
        var setting = await db.MaintenanceApprovalSettings
            .FirstOrDefaultAsync(item => item.PlantId == PlantScope.PlantId, cancellationToken);
        var approverName = setting is null ? null : await db.Users
            .Where(user => user.Email == setting.ApproverEmail)
            .Select(user => user.FullName)
            .FirstOrDefaultAsync(cancellationToken);
        approverName ??= setting is null ? null : await db.Employees
            .Where(employee => employee.Email == setting.ApproverEmail)
            .Select(employee => employee.FullName)
            .FirstOrDefaultAsync(cancellationToken);
        return Ok(new { approver_email = setting?.ApproverEmail, approver_name = approverName });
    }

    [HttpPut("approval-settings")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateApprovalSettings(
        [FromBody] ApprovalSettingsBody body,
        CancellationToken cancellationToken)
    {
        var email = body.ApproverEmail?.Trim();
        if (string.IsNullOrWhiteSpace(email) || email.Length > 254 ||
            !MailAddress.TryCreate(email, out var address) ||
            !address.Address.Equals(email, StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { error = "Enter a valid approver email address." });

        var approverUser = await db.Users.FirstOrDefaultAsync(user =>
            user.Email != null &&
            user.Email.ToLower() == email.ToLower() &&
            (user.PlantId == PlantScope.PlantId || user.Role == "Admin"),
            cancellationToken);
        var approverEmployee = await db.Employees.FirstOrDefaultAsync(employee =>
            employee.Email != null &&
            employee.Email.ToLower() == email.ToLower() &&
            employee.PlantId == PlantScope.PlantId &&
            employee.Status == "Active",
            cancellationToken);
        if (approverUser is null && approverEmployee is null)
            return BadRequest(new { error = "Approver email must belong to an active employee in this plant or a portal user assigned to this plant." });

        var approverEmail = approverUser?.Email ?? approverEmployee!.Email;
        var approverName = approverUser?.FullName ?? approverEmployee!.FullName;
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var executionStrategy = db.Database.CreateExecutionStrategy();
        var pendingApprovalEmails = new List<(string TicketNumber, string AssetNumber, string Priority, string ProblemDescription, string ApprovalLink)>();
        var reassignedCount = 0;
        await executionStrategy.ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            pendingApprovalEmails.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            var setting = await db.MaintenanceApprovalSettings
                .FirstOrDefaultAsync(item => item.PlantId == PlantScope.PlantId, cancellationToken);
            if (setting is null)
            {
                setting = new MaintenanceApprovalSetting { PlantId = PlantScope.PlantId };
                db.MaintenanceApprovalSettings.Add(setting);
            }

            setting.ApproverEmail = approverEmail;
            setting.UpdatedByUserId = userId;
            setting.UpdatedAt = DateTime.UtcNow;
            var pendingTickets = await db.MaintenanceTickets
                .Include(ticket => ticket.Asset)
                .Where(ticket => ticket.Asset.PlantId == PlantScope.PlantId && ticket.ApprovalStatus == "Pending")
                .ToListAsync(cancellationToken);
            reassignedCount = pendingTickets.Count;
            foreach (var ticket in pendingTickets)
            {
                var approvalLink = approvalLinks.Issue(ticket.Id);
                ticket.ApprovalApproverUserId = approverUser?.Id;
                ticket.ApprovalApproverEmail = approverEmail;
                ticket.ApprovalTokenHash = approvalLink.TokenHash;
                ticket.ApprovalTokenExpiresAt = approvalLink.ExpiresAt;
                ticket.UpdatedAt = DateTime.UtcNow;
                pendingApprovalEmails.Add((
                    ticket.TicketNumber,
                    ticket.Asset.AssetNumber,
                    ticket.Priority,
                    ticket.ProblemDescription,
                    approvalLink.Url));
            }

            if (reassignedCount > 0 && approverUser is not null)
            {
                db.Notifications.Add(new Notification
                {
                    Id = $"notif-{Guid.NewGuid():N}",
                    UserId = approverUser.Id,
                    Title = "Maintenance Approvals Reassigned",
                    Message = $"{reassignedCount} pending maintenance ticket(s) are now assigned to you.",
                    Type = "warning",
                    Link = "/maintenance#plant-chennai",
                    IsRead = false,
                    CreatedAt = DateTime.UtcNow
                });
            }

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        });

        var emailResults = new List<EmailSendResult>();
        foreach (var pending in pendingApprovalEmails)
        {
            emailResults.Add(await ticketEmail.SendForApprovalAsync(
                approverEmail,
                pending.TicketNumber,
                pending.AssetNumber,
                pending.Priority,
                pending.ProblemDescription,
                pending.ApprovalLink,
                cancellationToken));
        }

        var emailMessage = emailResults.FirstOrDefault(result => !result.Succeeded)?.ErrorMessage;
        return Ok(new
        {
            approver_email = approverEmail,
            approver_name = approverName,
            approver_email_sent = emailResults.Count == 0 ? (bool?)null : emailResults.All(result => result.Succeeded),
            email_message = emailMessage
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin,IT Supporter,IT Manager")]
    public async Task<IActionResult> CreateTicket([FromBody] CreateTicketBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.AssetId) || string.IsNullOrWhiteSpace(body.ProblemDescription))
            return BadRequest(new { error = "Asset and Problem Description are required." });
        var asset = await db.Assets
            .Where(item => item.Id == body.AssetId && item.PlantId == PlantScope.PlantId && !item.IsDeleted)
            .Select(item => new { item.Id, item.AssetNumber, item.CategoryId })
            .FirstOrDefaultAsync(cancellationToken);
        if (asset is null)
            return BadRequest(new { error = "Asset not found in Chennai Plant." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, asset.CategoryId, cancellationToken))
            return NotFound(new { error = "Asset not found in Chennai Plant." });
        if (body.VendorId is not null && !await db.Vendors.AnyAsync(item => item.Id == body.VendorId, cancellationToken))
            return BadRequest(new { error = "Vendor not found." });
        var approvalSetting = await db.MaintenanceApprovalSettings
            .FirstOrDefaultAsync(item => item.PlantId == PlantScope.PlantId, cancellationToken);
        if (approvalSetting is null)
            return Conflict(new { error = "Configure a maintenance approver in Settings before creating tickets." });
        var approverUser = await db.Users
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
        if (approverUser is null && !approverEmployeeExists)
            return Conflict(new { error = "The configured approver must be an active employee in this plant or an assigned portal user. Update the approver in Settings." });

        var approverEmail = approvalSetting.ApproverEmail;
        var approverId = approverUser?.Id;
        var ticketId = $"maint-{Guid.NewGuid():N}";
        var approvalLink = approvalLinks.Issue(ticketId);
        var ticketNumber = string.Empty;
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var executionStrategy = db.Database.CreateExecutionStrategy();
        await executionStrategy.ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            var currentAsset = await db.Assets.FirstOrDefaultAsync(item =>
                item.Id == asset.Id && item.PlantId == PlantScope.PlantId && !item.IsDeleted,
                cancellationToken);
            if (currentAsset is null)
                throw new KeyNotFoundException("Asset not found in Chennai Plant.");

            ticketNumber = await ticketNumbers.NextAsync(DateTime.UtcNow.Year, cancellationToken);
            var ticket = new MaintenanceTicket
            {
                Id = ticketId,
                TicketNumber = ticketNumber,
                AssetId = currentAsset.Id,
                ReportedByUserId = userId,
                ProblemDescription = body.ProblemDescription.Trim(),
                Priority = body.Priority ?? "Medium",
                AssignedTechnicianName = body.AssignedTechnicianName,
                ReportedDate = DateOnly.FromDateTime(DateTime.UtcNow),
                StartDate = DateOnly.FromDateTime(DateTime.UtcNow),
                VendorId = body.VendorId,
                SpareParts = body.SpareParts,
                Status = "Open",
                ApprovalStatus = "Pending",
                ApprovalApproverUserId = approverId,
                ApprovalApproverEmail = approverEmail,
                ApprovalTokenHash = approvalLink.TokenHash,
                ApprovalTokenExpiresAt = approvalLink.ExpiresAt,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            currentAsset.Status = "Under Maintenance";
            currentAsset.UpdatedAt = DateTime.UtcNow;
            db.MaintenanceTickets.Add(ticket);
            if (approverId is not null)
            {
                db.Notifications.Add(new Notification
                {
                    Id = $"notif-{Guid.NewGuid():N}",
                    UserId = approverId,
                    Title = "Maintenance Ticket Awaiting Approval",
                    Message = $"{ticketNumber}: {currentAsset.AssetNumber} flagged for maintenance ({ticket.Priority} priority)",
                    Type = "warning",
                    Link = $"/maintenance/approval/{ticket.Id}#plant-chennai",
                    IsRead = false,
                    CreatedAt = DateTime.UtcNow
                });
            }
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        });

        var emailResult = await ticketEmail.SendForApprovalAsync(
            approverEmail,
            ticketNumber,
            asset.AssetNumber,
            body.Priority ?? "Medium",
            body.ProblemDescription.Trim(),
            approvalLink.Url,
            cancellationToken);

        await activity.LogAsync(userId, User.Identity?.Name ?? userId,
            "MAINTENANCE_CREATED", "Maintenance", ticketId, ticketNumber,
            previousValues: new { asset_status = "Available" },
            newValues: new { asset_status = "Under Maintenance", ticket_priority = body.Priority ?? "Medium", technician = body.AssignedTechnicianName },
            remarks: $"Ticket {ticketNumber} logged for {asset.AssetNumber}: {body.ProblemDescription.Trim()}",
            cancellationToken: cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new
        {
            success = true,
            ticket_id = ticketId,
            ticket_number = ticketNumber,
            approver_email_sent = emailResult.Succeeded,
            email_message = emailResult.ErrorMessage
        });
    }

    [HttpGet("{id}/approval")]
    public async Task<IActionResult> GetTicketForApproval(string id, CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
            return Unauthorized();
        var ticket = await db.MaintenanceTickets
            .Where(item => item.Id == id && item.Asset.PlantId == PlantScope.PlantId &&
                item.ApprovalApproverUserId == userId)
            .Select(item => new
            {
                item.Id,
                item.TicketNumber,
                item.Status,
                approval_status = item.ApprovalStatus,
                approval_comments = item.ApprovalComments,
                approval_decided_at = item.ApprovalDecidedAt,
                item.Priority,
                problem_description = item.ProblemDescription,
                item.ReportedDate,
                item.AssignedTechnicianName,
                item.SpareParts,
                item.RepairCost,
                asset_id = item.AssetId,
                asset_number = item.Asset.AssetNumber,
                asset_name = item.Asset.Name,
                item.Asset.Brand,
                item.Asset.Model,
                item.Asset.SerialNumber,
                item.Asset.Condition,
                category_name = item.Asset.Category.Name,
                reported_by_name = db.Users.Where(user => user.Id == item.ReportedByUserId)
                    .Select(user => user.FullName).FirstOrDefault()
            })
            .FirstOrDefaultAsync(cancellationToken);
        return ticket is null ? NotFound(new { error = "Ticket not found or you are not its assigned approver." }) : Ok(new { ticket });
    }

    [HttpPost("{id}/approval")]
    public async Task<IActionResult> DecideTicketApproval(
        string id,
        [FromBody] TicketApprovalBody body,
        CancellationToken cancellationToken)
    {
        if (User.IsInRole("IT Supporter"))
            return Forbid();
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
            return Unauthorized();
        if (body.Decision is not ("Approved" or "Rejected"))
            return BadRequest(new { error = "Decision must be Approved or Rejected." });
        var comments = body.Comments?.Trim();
        if (body.Decision == "Rejected" && string.IsNullOrWhiteSpace(comments))
            return BadRequest(new { error = "A reason is required when rejecting a ticket." });
        if (comments?.Length > 2000)
            return BadRequest(new { error = "Approval comments cannot exceed 2000 characters." });

        var ticket = await db.MaintenanceTickets
            .Where(item => item.Id == id && item.Asset.PlantId == PlantScope.PlantId &&
                item.ApprovalApproverUserId == userId && item.ApprovalStatus == "Pending")
            .Select(item => new
            {
                item.Id,
                item.TicketNumber,
                item.Asset.AssetNumber,
                item.ReportedByUserId
            })
            .FirstOrDefaultAsync(cancellationToken);
        if (ticket is null)
        {
            var isAssignedApprover = await db.MaintenanceTickets.AnyAsync(item =>
                item.Id == id && item.Asset.PlantId == PlantScope.PlantId &&
                item.ApprovalApproverUserId == userId, cancellationToken);
            return isAssignedApprover
                ? Conflict(new { error = "This ticket has already been reviewed." })
                : NotFound(new { error = "Ticket not found or you are not its assigned approver." });
        }

        var decidedAt = DateTime.UtcNow;
        var executionStrategy = db.Database.CreateExecutionStrategy();
        var updated = await executionStrategy.ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            var changed = await db.MaintenanceTickets
                .Where(item => item.Id == id && item.Asset.PlantId == PlantScope.PlantId &&
                    item.ApprovalApproverUserId == userId && item.ApprovalStatus == "Pending")
                .ExecuteUpdateAsync(update => update
                    .SetProperty(item => item.ApprovalStatus, body.Decision!)
                    .SetProperty(item => item.ApprovalComments, comments)
                    .SetProperty(item => item.ApprovalDecisionByUserId, userId)
                        .SetProperty(item => item.ApprovalDecisionByEmail, (string?)null)
                        .SetProperty(item => item.ApprovalTokenHash, (string?)null)
                        .SetProperty(item => item.ApprovalTokenExpiresAt, (DateTime?)null)
                    .SetProperty(item => item.ApprovalDecidedAt, decidedAt)
                    .SetProperty(item => item.UpdatedAt, decidedAt),
                    cancellationToken);
            if (changed == 0)
                return false;

            await activity.LogAsync(userId, User.Identity?.Name ?? userId,
                body.Decision == "Approved" ? "MAINTENANCE_APPROVED" : "MAINTENANCE_REJECTED",
                "Maintenance", ticket.Id, ticket.TicketNumber,
                newValues: new { approval_status = body.Decision, comments },
                remarks: $"Ticket {ticket.TicketNumber} {body.Decision.ToLowerInvariant()} by approver.",
                cancellationToken: cancellationToken);
            await activity.NotifyAsync(ticket.ReportedByUserId,
                body.Decision == "Approved" ? "Maintenance Ticket Approved" : "Maintenance Ticket Rejected",
                $"{ticket.TicketNumber} for {ticket.AssetNumber} was {body.Decision.ToLowerInvariant()}." +
                (string.IsNullOrWhiteSpace(comments) ? "" : $" Reason: {comments}"),
                body.Decision == "Approved" ? "success" : "alert",
                "/maintenance", cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        });
        if (!updated)
            return Conflict(new { error = "This ticket has already been reviewed." });
        return Ok(new { success = true, approval_status = body.Decision });
    }

    [AllowAnonymous]
    [HttpGet("{id}/approval-link")]
    public async Task<IActionResult> GetTicketForApprovalLink(
        string id,
        [FromQuery] string? token,
        CancellationToken cancellationToken)
    {
        var tokenHash = MaintenanceApprovalLinkService.Hash(token);
        if (tokenHash is null)
            return NotFound(new { error = "This approval link is invalid, expired, or already used." });

        var now = DateTime.UtcNow;
        var ticket = await db.MaintenanceTickets
            .Where(item => item.Id == id && item.Asset.PlantId == PlantScope.PlantId &&
                item.ApprovalStatus == "Pending" &&
                item.ApprovalTokenHash == tokenHash &&
                item.ApprovalTokenExpiresAt > now)
            .Select(item => new
            {
                item.Id,
                item.TicketNumber,
                item.Status,
                approval_status = item.ApprovalStatus,
                approval_comments = item.ApprovalComments,
                approval_decided_at = item.ApprovalDecidedAt,
                item.Priority,
                problem_description = item.ProblemDescription,
                item.ReportedDate,
                item.AssignedTechnicianName,
                item.SpareParts,
                item.RepairCost,
                asset_id = item.AssetId,
                asset_number = item.Asset.AssetNumber,
                asset_name = item.Asset.Name,
                item.Asset.Brand,
                item.Asset.Model,
                item.Asset.SerialNumber,
                item.Asset.Condition,
                category_name = item.Asset.Category.Name,
                reported_by_name = db.Users.Where(user => user.Id == item.ReportedByUserId)
                    .Select(user => user.FullName).FirstOrDefault()
            })
            .FirstOrDefaultAsync(cancellationToken);

        return ticket is null
            ? NotFound(new { error = "This approval link is invalid, expired, or already used." })
            : Ok(new { ticket });
    }

    [AllowAnonymous]
    [HttpPost("{id}/approval-link")]
    public async Task<IActionResult> DecideTicketApprovalByLink(
        string id,
        [FromBody] EmailApprovalBody body,
        CancellationToken cancellationToken)
    {
        if (User.Identity?.IsAuthenticated == true && User.IsInRole("IT Supporter"))
            return Forbid();
        var tokenHash = MaintenanceApprovalLinkService.Hash(body.Token);
        if (tokenHash is null)
            return NotFound(new { error = "This approval link is invalid, expired, or already used." });
        if (body.Decision is not ("Approved" or "Rejected"))
            return BadRequest(new { error = "Decision must be Approved or Rejected." });

        var comments = body.Comments?.Trim();
        if (body.Decision == "Rejected" && string.IsNullOrWhiteSpace(comments))
            return BadRequest(new { error = "A reason is required when rejecting a ticket." });
        if (comments?.Length > 2000)
            return BadRequest(new { error = "Approval comments cannot exceed 2000 characters." });

        var now = DateTime.UtcNow;
        var ticket = await db.MaintenanceTickets
            .Where(item => item.Id == id && item.Asset.PlantId == PlantScope.PlantId &&
                item.ApprovalStatus == "Pending" &&
                item.ApprovalTokenHash == tokenHash &&
                item.ApprovalTokenExpiresAt > now)
            .Select(item => new
            {
                item.Id,
                item.TicketNumber,
                asset_number = item.Asset.AssetNumber,
                item.ReportedByUserId,
                approver_email = item.ApprovalApproverEmail
            })
            .FirstOrDefaultAsync(cancellationToken);
        if (ticket is null || string.IsNullOrWhiteSpace(ticket.approver_email))
            return NotFound(new { error = "This approval link is invalid, expired, or already used." });

        var approverUser = await db.Users
            .Where(user => user.Email == ticket.approver_email)
            .Select(user => new { user.Id, user.FullName })
            .FirstOrDefaultAsync(cancellationToken);
        var approverEmployee = await db.Employees
            .Where(employee => employee.Email == ticket.approver_email && employee.PlantId == PlantScope.PlantId)
            .Select(employee => new { employee.Id, employee.FullName })
            .FirstOrDefaultAsync(cancellationToken);
        var actorId = approverUser?.Id ?? approverEmployee?.Id ?? $"email-{tokenHash[..32]}";
        var actorName = approverUser?.FullName ?? approverEmployee?.FullName ?? ticket.approver_email;
        var decidedAt = DateTime.UtcNow;
        var executionStrategy = db.Database.CreateExecutionStrategy();
        var updated = await executionStrategy.ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            var changed = await db.MaintenanceTickets
                .Where(item => item.Id == id && item.Asset.PlantId == PlantScope.PlantId &&
                    item.ApprovalStatus == "Pending" &&
                    item.ApprovalTokenHash == tokenHash &&
                    item.ApprovalTokenExpiresAt > decidedAt)
                .ExecuteUpdateAsync(update => update
                    .SetProperty(item => item.ApprovalStatus, body.Decision!)
                    .SetProperty(item => item.ApprovalComments, comments)
                    .SetProperty(item => item.ApprovalDecisionByUserId, approverUser == null ? null : approverUser.Id)
                    .SetProperty(item => item.ApprovalDecisionByEmail, ticket.approver_email)
                    .SetProperty(item => item.ApprovalTokenHash, (string?)null)
                    .SetProperty(item => item.ApprovalTokenExpiresAt, (DateTime?)null)
                    .SetProperty(item => item.ApprovalDecidedAt, decidedAt)
                    .SetProperty(item => item.UpdatedAt, decidedAt),
                    cancellationToken);
            if (changed == 0)
                return false;

            await activity.LogAsync(actorId, actorName,
                body.Decision == "Approved" ? "MAINTENANCE_APPROVED" : "MAINTENANCE_REJECTED",
                "Maintenance", ticket.Id, ticket.TicketNumber,
                newValues: new { approval_status = body.Decision, comments },
                remarks: $"Ticket {ticket.TicketNumber} {body.Decision.ToLowerInvariant()} by email approval link.",
                cancellationToken: cancellationToken);
            await activity.NotifyAsync(ticket.ReportedByUserId,
                body.Decision == "Approved" ? "Maintenance Ticket Approved" : "Maintenance Ticket Rejected",
                $"{ticket.TicketNumber} for {ticket.asset_number} was {body.Decision.ToLowerInvariant()}." +
                (string.IsNullOrWhiteSpace(comments) ? "" : $" Reason: {comments}"),
                body.Decision == "Approved" ? "success" : "alert",
                "/maintenance", cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        });

        if (!updated)
            return Conflict(new { error = "This approval link has already been used or the ticket is no longer pending." });
        return Ok(new { success = true, approval_status = body.Decision });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateTicket(string id, [FromBody] UpdateTicketBody body, CancellationToken cancellationToken)
    {
        var ticket = await db.MaintenanceTickets.FirstOrDefaultAsync(item =>
            item.Id == id && item.Asset.PlantId == PlantScope.PlantId, cancellationToken);
        if (ticket is null)
            return NotFound(new { error = "Ticket not found" });
        if (body.VendorId is not null && !await db.Vendors.AnyAsync(item => item.Id == body.VendorId, cancellationToken))
            return BadRequest(new { error = "Vendor not found." });
        var isResolving = body.Status is "Resolved" or "Closed";
        var previousStatus = ticket.Status;
        ticket.Status = body.Status ?? ticket.Status;
        ticket.Priority = body.Priority ?? ticket.Priority;
        ticket.AssignedTechnicianName = body.AssignedTechnicianName ?? ticket.AssignedTechnicianName;
        ticket.VendorId = body.VendorId ?? ticket.VendorId;
        ticket.RepairCost = body.RepairCost ?? ticket.RepairCost;
        ticket.SpareParts = body.SpareParts ?? ticket.SpareParts;
        ticket.ResolutionNotes = body.ResolutionNotes ?? ticket.ResolutionNotes;
        ticket.CompletionDate = isResolving ? DateOnly.FromDateTime(DateTime.UtcNow) : ticket.CompletionDate;
        ticket.UpdatedAt = DateTime.UtcNow;
        var asset = ticket.Asset;
        if (isResolving)
        {
            asset.Status = "Available";
            asset.Condition = body.ReturnCondition ?? "Good";
            asset.UpdatedAt = DateTime.UtcNow;
        }
        await db.SaveChangesAsync(cancellationToken);
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await activity.LogAsync(userId, User.Identity?.Name ?? userId,
            isResolving ? "MAINTENANCE_RESOLVED" : "MAINTENANCE_UPDATED",
            "Maintenance", ticket.Id, ticket.TicketNumber,
            previousValues: new { status = previousStatus },
            newValues: new { ticket.Status, body.RepairCost, body.ResolutionNotes },
            remarks: $"Ticket {ticket.TicketNumber} updated to {ticket.Status}. Notes: {body.ResolutionNotes ?? "None"}",
            cancellationToken: cancellationToken);
        if (isResolving)
        {
            await activity.NotifyAsync(null, "Maintenance Resolved",
                $"{ticket.TicketNumber} resolved for {asset.AssetNumber}. Asset returned to Available pool.",
                "success", $"/inventory/{asset.Id}", cancellationToken);
        }
        return Ok(new { success = true, message = "Ticket updated successfully." });
    }

    private static bool Filter(string? value) =>
        !string.IsNullOrWhiteSpace(value) && !value.Equals("all", StringComparison.OrdinalIgnoreCase);

    public sealed record CreateTicketBody(string? AssetId, string? ProblemDescription, string? Priority,
        string? AssignedTechnicianName, string? VendorId, string? SpareParts);
    public sealed record ApprovalSettingsBody(string? ApproverEmail);
    public sealed record TicketApprovalBody(string? Decision, string? Comments);
    public sealed record EmailApprovalBody(string? Token, string? Decision, string? Comments);
    public sealed record UpdateTicketBody(string? Status, string? Priority, string? AssignedTechnicianName,
        string? VendorId, decimal? RepairCost, string? SpareParts, string? ResolutionNotes, string? ReturnCondition);
}
