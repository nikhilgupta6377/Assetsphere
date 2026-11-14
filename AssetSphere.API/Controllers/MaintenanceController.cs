using System.Security.Claims;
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
public sealed class MaintenanceController(ApplicationDbContext db, IActivityService activity) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetTickets(
        [FromQuery] string? status,
        [FromQuery] string? priority,
        [FromQuery(Name = "asset_id")] string? assetId,
        CancellationToken cancellationToken)
    {
        var query = db.MaintenanceTickets.Where(ticket => ticket.Asset.PlantId == PlantScope.PlantId);
        if (Filter(status))
            query = query.Where(ticket => ticket.Status == status);
        if (Filter(priority))
            query = query.Where(ticket => ticket.Priority == priority);
        if (Filter(assetId))
            query = query.Where(ticket => ticket.AssetId == assetId);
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

    [HttpPost]
    [Authorize(Roles = "Super Admin,IT Administrator,IT Engineer,Store Manager")]
    public async Task<IActionResult> CreateTicket([FromBody] CreateTicketBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.AssetId) || string.IsNullOrWhiteSpace(body.ProblemDescription))
            return BadRequest(new { error = "Asset and Problem Description are required." });
        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == body.AssetId && item.PlantId == PlantScope.PlantId && !item.IsDeleted, cancellationToken);
        if (asset is null)
            return BadRequest(new { error = "Asset not found in Chennai Plant." });
        if (body.VendorId is not null && !await db.Vendors.AnyAsync(item => item.Id == body.VendorId, cancellationToken))
            return BadRequest(new { error = "Vendor not found." });

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var year = DateTime.UtcNow.Year;
        var count = await db.MaintenanceTickets.CountAsync(ticket => ticket.TicketNumber.StartsWith($"TKT-{year}-"), cancellationToken);
        var ticketNumber = $"TKT-{year}-{count + 1001:D5}";
        var ticket = new MaintenanceTicket
        {
            Id = $"maint-{Guid.NewGuid():N}",
            TicketNumber = ticketNumber,
            AssetId = asset.Id,
            ReportedByUserId = User.FindFirstValue(ClaimTypes.NameIdentifier)!,
            ProblemDescription = body.ProblemDescription.Trim(),
            Priority = body.Priority ?? "Medium",
            AssignedTechnicianName = body.AssignedTechnicianName,
            ReportedDate = DateOnly.FromDateTime(DateTime.UtcNow),
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow),
            VendorId = body.VendorId,
            SpareParts = body.SpareParts,
            Status = "Open",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        asset.Status = "Under Maintenance";
        asset.UpdatedAt = DateTime.UtcNow;
        db.MaintenanceTickets.Add(ticket);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await activity.LogAsync(userId, User.Identity?.Name ?? userId,
            "MAINTENANCE_CREATED", "Maintenance", ticket.Id, ticket.TicketNumber,
            previousValues: new { asset_status = "Available" },
            newValues: new { asset_status = "Under Maintenance", ticket.Priority, technician = ticket.AssignedTechnicianName },
            remarks: $"Ticket {ticketNumber} logged for {asset.AssetNumber}: {ticket.ProblemDescription}",
            cancellationToken: cancellationToken);
        await activity.NotifyAsync(null, "Maintenance Ticket Created",
            $"{ticketNumber}: {asset.AssetNumber} flagged for maintenance ({ticket.Priority} priority)",
            "warning", "/maintenance", cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new { success = true, ticket_id = ticket.Id, ticket_number = ticketNumber });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Super Admin,IT Administrator,IT Engineer")]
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
    public sealed record UpdateTicketBody(string? Status, string? Priority, string? AssignedTechnicianName,
        string? VendorId, decimal? RepairCost, string? SpareParts, string? ResolutionNotes, string? ReturnCondition);
}
