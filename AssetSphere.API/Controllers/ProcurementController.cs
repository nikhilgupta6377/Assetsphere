using System.Security.Claims;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/procurement")]
[Authorize]
public sealed class ProcurementController(ApplicationDbContext db, IActivityService activity) : ControllerBase
{
    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders(
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var orders = await db.PurchaseOrders.Where(order => order.PlantId == PlantScope.PlantId)
            .Where(order => !Filter(status) || order.Status == status)
            .OrderByDescending(order => order.OrderDate)
            .Select(order => new
            {
                order.Id, order.PoNumber, order.VendorId, order.OrderDate,
                order.ExpectedDeliveryDate, order.ActualDeliveryDate, order.TotalAmount,
                order.PlantId, order.Status, order.CreatedByUserId, order.Notes, order.CreatedAt,
                vendor_name = order.Vendor.Name,
                vendor_code = order.Vendor.Code,
                plant_name = order.Plant.Name,
                created_by_name = db.Users.Where(user => user.Id == order.CreatedByUserId).Select(user => user.FullName).FirstOrDefault(),
                item_count = db.PurchaseOrderItems.Count(item => item.PoId == order.Id),
                total_items_ordered = db.PurchaseOrderItems.Where(item => item.PoId == order.Id).Sum(item => (int?)item.Quantity),
                total_items_received = db.PurchaseOrderItems.Where(item => item.PoId == order.Id).Sum(item => (int?)item.ReceivedQuantity)
            }).ToListAsync(cancellationToken);
        return Ok(new { orders });
    }

    [HttpGet("orders/{id}")]
    public async Task<IActionResult> GetOrder(string id, CancellationToken cancellationToken)
    {
        var order = await db.PurchaseOrders
            .Where(item => item.PlantId == PlantScope.PlantId && (item.Id == id || item.PoNumber == id))
            .Select(item => new
            {
                item.Id, item.PoNumber, item.VendorId, item.OrderDate, item.ExpectedDeliveryDate,
                item.ActualDeliveryDate, item.TotalAmount, item.PlantId, item.Status,
                item.CreatedByUserId, item.Notes, item.CreatedAt,
                vendor_name = item.Vendor.Name,
                vendor_code = item.Vendor.Code,
                vendor_contact = item.Vendor.ContactPerson,
                vendor_email = item.Vendor.Email,
                vendor_phone = item.Vendor.Phone,
                plant_name = item.Plant.Name,
                plant_code = item.Plant.Code,
                created_by_name = db.Users.Where(user => user.Id == item.CreatedByUserId).Select(user => user.FullName).FirstOrDefault()
            }).FirstOrDefaultAsync(cancellationToken);
        if (order is null)
            return NotFound(new { error = "Purchase Order not found" });
        var items = await db.PurchaseOrderItems.Where(item => item.PoId == order.Id)
            .Select(item => new
            {
                item.Id, item.PoId, item.CategoryId, item.ModelName, item.Quantity, item.UnitPrice,
                item.ReceivedQuantity, category_name = item.Category.Name,
                category_type = item.Category.Type, category_prefix = item.Category.Prefix
            }).ToListAsync(cancellationToken);
        var linkedAssets = await db.Assets.Where(asset =>
                asset.PoNumber == order.PoNumber && asset.PlantId == PlantScope.PlantId && !asset.IsDeleted)
            .Select(asset => new
            {
                asset.Id, asset.AssetNumber, asset.Name, asset.Brand, asset.Model,
                asset.SerialNumber, asset.Status, asset.Condition, asset.CreatedAt
            }).ToListAsync(cancellationToken);
        return Ok(new Dictionary<string, object>
        {
            ["order"] = order,
            ["items"] = items,
            ["linkedAssets"] = linkedAssets
        });
    }

    [HttpPost("orders")]
    [Authorize(Roles = "Super Admin,IT Administrator,Store Manager")]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.VendorId) || string.IsNullOrWhiteSpace(body.PlantId) || body.Items.Count == 0)
            return BadRequest(new { error = "Vendor, Plant, and at least one item line are required." });
        if (!body.PlantId.Equals(PlantScope.PlantId, StringComparison.OrdinalIgnoreCase))
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "Purchase orders are restricted to Chennai Plant." });
        if (!await db.Vendors.AnyAsync(item => item.Id == body.VendorId, cancellationToken))
            return BadRequest(new { error = "Vendor not found." });
        var categoryIds = body.Items.Select(item => item.CategoryId).Distinct().ToList();
        if (categoryIds.Any(string.IsNullOrWhiteSpace) ||
            await db.AssetCategories.CountAsync(category => categoryIds.Contains(category.Id), cancellationToken) != categoryIds.Count)
            return BadRequest(new { error = "Every purchase order item must reference a valid asset category." });

        var year = DateTime.UtcNow.Year;
        var prefix = $"PO-{year}-";
        var count = await db.PurchaseOrders.CountAsync(order =>
            order.PlantId == PlantScope.PlantId && order.PoNumber.StartsWith(prefix), cancellationToken);
        var number = $"{prefix}{count + 101:D5}";
        var id = $"po-{Guid.NewGuid():N}";
        var now = DateTime.UtcNow;
        var items = body.Items.Select((item, index) => new PurchaseOrderItem
        {
            Id = $"poi-{id}-{index + 1}",
            PoId = id,
            CategoryId = item.CategoryId,
            ModelName = item.ModelName ?? "Standard Equipment",
            Quantity = Math.Max(1, item.Quantity),
            UnitPrice = Math.Max(0m, item.UnitPrice)
        }).ToList();
        var total = items.Sum(item => item.Quantity * item.UnitPrice);
        db.PurchaseOrders.Add(new PurchaseOrder
        {
            Id = id,
            PoNumber = number,
            VendorId = body.VendorId,
            OrderDate = DateOnly.FromDateTime(now),
            ExpectedDeliveryDate = body.ExpectedDeliveryDate,
            TotalAmount = total,
            PlantId = PlantScope.PlantId,
            Status = "Submitted",
            CreatedByUserId = User.FindFirstValue(ClaimTypes.NameIdentifier)!,
            Notes = body.Notes,
            CreatedAt = now,
            PurchaseOrderItems = items
        });
        await db.SaveChangesAsync(cancellationToken);
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await activity.LogAsync(userId, User.Identity?.Name ?? userId,
            "PO_CREATED", "Procurement", id, number,
            newValues: new { poNum = number, totalAmount = total, plant_id = PlantScope.PlantId, itemsCount = items.Count },
            remarks: $"Purchase Order {number} created with total value INR {total}",
            cancellationToken: cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new { success = true, po_id = id, po_number = number });
    }

    [HttpPost("orders/{id}/receive")]
    [Authorize(Roles = "Super Admin,IT Administrator,Store Manager")]
    public async Task<IActionResult> ReceiveOrder(string id, [FromBody] ReceiveOrderBody body, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var order = await db.PurchaseOrders.Include(item => item.PurchaseOrderItems)
            .FirstOrDefaultAsync(item => item.Id == id && item.PlantId == PlantScope.PlantId, cancellationToken);
        if (order is null)
            return NotFound(new { error = "Purchase Order not found" });
        if (body.LocationId is not null &&
            !await db.Locations.AnyAsync(item => item.Id == body.LocationId && item.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "Receiving location is not available in Chennai Plant." });
        var receivedItems = body.ReceivedItems ?? [];
        var created = new List<string>();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var warrantyMonths = body.WarrantyMonths > 0 ? Math.Min(body.WarrantyMonths, 120) : 36;
        var warrantyExpiry = today.AddMonths(warrantyMonths);
        foreach (var receipt in receivedItems)
        {
            var poItem = order.PurchaseOrderItems.FirstOrDefault(item => item.Id == receipt.PoiId);
            if (poItem is null)
                return BadRequest(new { error = "A receipt item does not belong to this purchase order." });
            var quantity = Math.Min(Math.Max(0, receipt.Quantity), poItem.Quantity - poItem.ReceivedQuantity);
            if (quantity == 0)
                continue;
            var category = await db.AssetCategories.FirstAsync(item => item.Id == poItem.CategoryId, cancellationToken);
            for (var index = 0; index < quantity; index++)
            {
                var assetNumber = await NextAssetNumberAsync(category.Prefix, cancellationToken);
                var assetId = $"ast-{assetNumber.ToLowerInvariant()}";
                var brand = receipt.Brand ?? "Dixon Certified";
                var asset = new Asset
                {
                    Id = assetId,
                    AssetNumber = assetNumber,
                    SerialNumber = $"SN-{Guid.NewGuid():N}"[..18].ToUpperInvariant(),
                    Barcode = $"890{Guid.NewGuid():N}"[..15],
                    Name = $"{brand} {poItem.ModelName}",
                    CategoryId = poItem.CategoryId,
                    Brand = brand,
                    Model = poItem.ModelName,
                    PlantId = PlantScope.PlantId,
                    LocationId = body.LocationId,
                    Status = "Available",
                    Condition = "New",
                    PurchaseDate = today,
                    PurchaseCost = poItem.UnitPrice,
                    VendorId = order.VendorId,
                    PoNumber = order.PoNumber,
                    InvoiceNumber = body.InvoiceNumber ?? $"INV-{order.PoNumber}",
                    WarrantyStart = today,
                    WarrantyExpiry = warrantyExpiry,
                    AmcDetails = "Standard OEM Warranty",
                    QrCodeData = assetNumber,
                    Description = $"Received via Purchase Order {order.PoNumber}",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow,
                    IsDeleted = false
                };
                db.Assets.Add(asset);
                db.AssetSpecifications.Add(new AssetSpecification
                {
                    Id = $"spec-{assetId}",
                    AssetId = assetId,
                    Processor = "Intel Core i5 / OEM Standard",
                    Ram = "16GB",
                    Storage = "512GB SSD",
                    Os = "Windows 11 Pro"
                });
                created.Add(assetNumber);
            }
            poItem.ReceivedQuantity += quantity;
        }
        var allReceived = order.PurchaseOrderItems.All(item => item.ReceivedQuantity >= item.Quantity);
        var anyReceived = order.PurchaseOrderItems.Any(item => item.ReceivedQuantity > 0);
        order.Status = allReceived ? "Received" : anyReceived ? "Partially Received" : order.Status;
        if (allReceived)
            order.ActualDeliveryDate = today;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await activity.LogAsync(userId, User.Identity?.Name ?? userId,
            "PO_RECEIVED", "Procurement", order.Id, order.PoNumber,
            newValues: new { createdCount = created.Count, order.Status },
            remarks: $"Received {created.Count} assets from PO {order.PoNumber}. Registered into available stock.",
            cancellationToken: cancellationToken);
        await activity.NotifyAsync(null, "PO Stock Received & Registered",
            $"{created.Count} new assets registered from PO {order.PoNumber} into Chennai Plant",
            "success", "/procurement", cancellationToken);
        return Ok(new { success = true, count = created.Count, created_assets = created });
    }

    private async Task<string> NextAssetNumberAsync(string prefix, CancellationToken cancellationToken)
    {
        var numbers = await db.Assets.Where(asset => asset.AssetNumber.StartsWith($"{prefix}-"))
            .Select(asset => asset.AssetNumber)
            .ToListAsync(cancellationToken);
        var next = numbers.Select(number =>
        {
            var suffix = number.Split('-').Last();
            return int.TryParse(suffix, out var value) ? value : 0;
        }).DefaultIfEmpty(0).Max() + 1;
        string candidate;
        do
        {
            candidate = $"{prefix}-{next++:D6}";
        } while (numbers.Contains(candidate, StringComparer.OrdinalIgnoreCase));
        return candidate;
    }

    private static bool Filter(string? value) =>
        !string.IsNullOrWhiteSpace(value) && !value.Equals("all", StringComparison.OrdinalIgnoreCase);

    public sealed record CreateOrderBody(string? VendorId, string? PlantId, DateOnly? ExpectedDeliveryDate, string? Notes, List<OrderItemBody> Items);
    public sealed record OrderItemBody(string CategoryId, string? ModelName, int Quantity, decimal UnitPrice);
    public sealed record ReceiveOrderBody(List<ReceiptItemBody>? ReceivedItems, string? LocationId, string? InvoiceNumber, int WarrantyMonths);
    public sealed record ReceiptItemBody(string PoiId, int Quantity, string? Brand);
}
