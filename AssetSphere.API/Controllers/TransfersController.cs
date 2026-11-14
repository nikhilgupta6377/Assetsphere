using System.Security.Claims;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/transfers")]
[Authorize]
public sealed class TransfersController(ApplicationDbContext db, IActivityService activity) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetTransfers(
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var query = db.AssetTransfers.Where(transfer =>
            transfer.FromPlantId == PlantScope.PlantId &&
            transfer.ToPlantId == PlantScope.PlantId &&
            transfer.Asset.PlantId == PlantScope.PlantId);
        if (!string.IsNullOrWhiteSpace(status) && !status.Equals("all", StringComparison.OrdinalIgnoreCase))
            query = query.Where(transfer => transfer.Status == status);

        var transfers = await query.OrderByDescending(transfer => transfer.CreatedAt)
            .Select(transfer => new
            {
                transfer.Id,
                transfer.TransferNumber,
                transfer.AssetId,
                transfer.FromPlantId,
                transfer.ToPlantId,
                transfer.FromLocationId,
                transfer.ToLocationId,
                transfer.FromCustodianId,
                transfer.ToCustodianId,
                transfer.TransferDate,
                transfer.Reason,
                transfer.Status,
                transfer.InitiatedByUserId,
                transfer.ApprovedByUserId,
                transfer.ReceivedByUserId,
                transfer.DispatchDate,
                transfer.CompletionDate,
                transfer.Remarks,
                transfer.CreatedAt,
                asset_number = transfer.Asset.AssetNumber,
                asset_name = transfer.Asset.Name,
                transfer.Asset.Brand,
                transfer.Asset.Model,
                from_plant_name = transfer.FromPlant.Name,
                to_plant_name = transfer.ToPlant.Name,
                from_room = transfer.FromLocationId == null ? null :
                    db.Locations.Where(location => location.Id == transfer.FromLocationId).Select(location => location.Room).FirstOrDefault(),
                to_room = transfer.ToLocationId == null ? null :
                    db.Locations.Where(location => location.Id == transfer.ToLocationId).Select(location => location.Room).FirstOrDefault(),
                initiated_by_name = db.Users.Where(user => user.Id == transfer.InitiatedByUserId).Select(user => user.FullName).FirstOrDefault(),
                approved_by_name = transfer.ApprovedByUserId == null ? null :
                    db.Users.Where(user => user.Id == transfer.ApprovedByUserId).Select(user => user.FullName).FirstOrDefault(),
                received_by_name = transfer.ReceivedByUserId == null ? null :
                    db.Users.Where(user => user.Id == transfer.ReceivedByUserId).Select(user => user.FullName).FirstOrDefault()
            })
            .ToListAsync(cancellationToken);
        return Ok(new { transfers });
    }

    [HttpPost]
    [Authorize(Roles = "Super Admin,IT Administrator,IT Engineer,Store Manager")]
    public async Task<IActionResult> CreateTransfer([FromBody] CreateTransferBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.AssetId) ||
            string.IsNullOrWhiteSpace(body.ToPlantId) ||
            string.IsNullOrWhiteSpace(body.Reason))
            return BadRequest(new { error = "Asset, Destination Plant, and Reason are required." });
        if (!body.ToPlantId.Equals(PlantScope.PlantId, StringComparison.OrdinalIgnoreCase))
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "Transfers are restricted to Chennai Plant." });

        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == body.AssetId && item.PlantId == PlantScope.PlantId && !item.IsDeleted, cancellationToken);
        if (asset is null)
            return NotFound(new { error = "Asset not found in Chennai Plant." });
        if (body.ToLocationId is not null &&
            !await db.Locations.AnyAsync(location => location.Id == body.ToLocationId && location.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "Destination location is not available in Chennai Plant." });
        if (asset.LocationId is not null &&
            !await db.Locations.AnyAsync(location => location.Id == asset.LocationId && location.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "The asset's current location is not available in Chennai Plant." });

        var yearPrefix = $"TRF-{DateTime.UtcNow.Year}-";
        var count = await db.AssetTransfers.CountAsync(transfer =>
            transfer.FromPlantId == PlantScope.PlantId && transfer.TransferNumber.StartsWith(yearPrefix), cancellationToken);
        var transferNumber = $"{yearPrefix}{count + 1:D6}";
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        var transfer = new AssetTransfer
        {
            Id = $"trf-{Guid.NewGuid():N}",
            TransferNumber = transferNumber,
            AssetId = asset.Id,
            FromPlantId = PlantScope.PlantId,
            ToPlantId = PlantScope.PlantId,
            FromLocationId = asset.LocationId,
            ToLocationId = body.ToLocationId,
            FromCustodianId = asset.AssignedToEmployeeId,
            ToCustodianId = body.ToCustodianId,
            TransferDate = DateOnly.FromDateTime(DateTime.UtcNow),
            Reason = body.Reason.Trim(),
            Status = "Initiated",
            InitiatedByUserId = userId,
            Remarks = body.Remarks,
            CreatedAt = DateTime.UtcNow
        };
        db.AssetTransfers.Add(transfer);
        await db.SaveChangesAsync(cancellationToken);
        await activity.LogAsync(userId, User.Identity?.Name ?? userId,
            "TRANSFER_INITIATED", "Transfer", transfer.Id, transfer.TransferNumber,
            newValues: new { asset = asset.AssetNumber, from = transfer.FromPlantId, to = transfer.ToPlantId, transfer.Reason },
            remarks: $"Internal Chennai transfer initiated for {asset.AssetNumber}",
            cancellationToken: cancellationToken);
        await activity.NotifyAsync(null, "Asset Transfer Initiated",
            $"{transferNumber}: Internal Chennai transfer request for {asset.AssetNumber}",
            "info", "/transfers", cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new
        {
            success = true,
            transfer_id = transfer.Id,
            transfer_number = transfer.TransferNumber
        });
    }

    [HttpPut("{id}/dispatch")]
    [Authorize(Roles = "Super Admin,IT Administrator,Store Manager,IT Engineer")]
    public async Task<IActionResult> DispatchTransfer(string id, [FromBody] DispatchTransferBody body, CancellationToken cancellationToken)
    {
        var transfer = await FindChennaiTransferAsync(id, cancellationToken);
        if (transfer is null)
            return NotFound(new { error = "Transfer not found" });
        if (transfer.Status is not ("Initiated" or "Approved"))
            return BadRequest(new { error = $"Cannot dispatch transfer in '{transfer.Status}' status." });
        transfer.Status = "In Transit";
        transfer.ApprovedByUserId ??= User.FindFirstValue(ClaimTypes.NameIdentifier);
        transfer.DispatchDate = DateOnly.FromDateTime(DateTime.UtcNow);
        transfer.Remarks = body.CourierNotes ?? transfer.Remarks;
        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { success = true, message = "Transfer marked as In Transit" });
    }

    [HttpPut("{id}/receive")]
    [Authorize(Roles = "Super Admin,IT Administrator,Store Manager,IT Engineer")]
    public async Task<IActionResult> ReceiveTransfer(string id, [FromBody] ReceiveTransferBody body, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var transfer = await FindChennaiTransferAsync(id, cancellationToken);
        if (transfer is null)
            return NotFound(new { error = "Transfer record not found" });
        if (transfer.Status == "Completed")
            return BadRequest(new { error = "Transfer has already been completed." });
        if (transfer.Status is not ("Initiated" or "Approved" or "In Transit"))
            return BadRequest(new { error = $"Cannot receive transfer in '{transfer.Status}' status." });

        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == transfer.AssetId && item.PlantId == PlantScope.PlantId && !item.IsDeleted, cancellationToken);
        if (asset is null)
            return NotFound(new { error = "Asset not found in Chennai Plant." });
        var finalLocationId = body.ReceivingLocationId ?? transfer.ToLocationId ?? asset.LocationId;
        if (finalLocationId is not null &&
            !await db.Locations.AnyAsync(location => location.Id == finalLocationId && location.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "Receiving location is not available in Chennai Plant." });

        var oldLocation = asset.LocationId;
        transfer.Status = "Completed";
        transfer.ReceivedByUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        transfer.CompletionDate = DateOnly.FromDateTime(DateTime.UtcNow);
        transfer.ToLocationId = finalLocationId;
        transfer.Remarks = body.Remarks ?? transfer.Remarks;
        asset.LocationId = finalLocationId;
        asset.Status = "Available";
        asset.AssignedToEmployeeId = null;
        asset.AssignedDate = null;
        asset.CurrentCustodian = null;
        asset.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        await activity.LogAsync(userId, User.Identity?.Name ?? userId,
            "TRANSFER_COMPLETED", "Transfer", transfer.Id, transfer.TransferNumber,
            previousValues: new { plant_id = transfer.FromPlantId, location_id = oldLocation },
            newValues: new { plant_id = transfer.ToPlantId, location_id = finalLocationId },
            remarks: $"Asset {asset.AssetNumber} received at its Chennai destination.",
            cancellationToken: cancellationToken);
        await activity.NotifyAsync(null, "Transfer Completed",
            $"{asset.AssetNumber} successfully received and relocated within Chennai Plant",
            "success", $"/inventory/{asset.Id}", cancellationToken);
        return Ok(new { success = true, message = "Asset transfer completed successfully." });
    }

    private Task<AssetTransfer?> FindChennaiTransferAsync(string id, CancellationToken cancellationToken) =>
        db.AssetTransfers.FirstOrDefaultAsync(transfer =>
            transfer.Id == id &&
            transfer.FromPlantId == PlantScope.PlantId &&
            transfer.ToPlantId == PlantScope.PlantId &&
            transfer.Asset.PlantId == PlantScope.PlantId,
            cancellationToken);

    public sealed record CreateTransferBody(
        string? AssetId,
        string? ToPlantId,
        string? ToLocationId,
        string? ToCustodianId,
        string? Reason,
        string? Remarks);

    public sealed record DispatchTransferBody(string? CourierNotes);
    public sealed record ReceiveTransferBody(string? ReceivingLocationId, string? Remarks);
}
