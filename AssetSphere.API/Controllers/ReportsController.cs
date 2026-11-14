using AssetSphere.API.Data;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/reports")]
public sealed class ReportsController(ApplicationDbContext db) : ControllerBase
{
    private static readonly object[] Catalog =
    [
        new { id = "asset-register", name = "Master Asset Register", desc = "Complete inventory ledger with serial numbers, locations, and custodians." },
        new { id = "available-stock", name = "Available Assets Stock", desc = "Ready-to-deploy hardware categorized by plant and equipment type." },
        new { id = "assigned-assets", name = "Employee Allocation Ledger", desc = "Active hardware assignments mapped to employee ID and departments." },
        new { id = "maintenance-ledger", name = "Maintenance & Repair Costs", desc = "Ticket resolution logs, repair expenses, and vendor service records." },
        new { id = "warranty-expiry", name = "Warranty Expiration Schedule", desc = "Assets with OEM warranties expiring in 30, 60, or 90 days." },
        new { id = "procurement-register", name = "Purchase Orders & Invoices", desc = "Capital expenditure history, supplier shipments, and PO receipts." },
        new { id = "audit-discrepancies", name = "Physical Audit Discrepancies", desc = "Missing assets, relocated units, and unverified plant inventory." },
        new { id = "retired-assets", name = "Asset Disposal & Scrap Log", desc = "Decommissioned equipment, data wiping signoffs, and salvage recovery." }
    ];

    [HttpGet("catalog")]
    [AllowAnonymous]
    public IActionResult GetCatalog() => Ok(new { reports = Catalog });

    [HttpGet("query")]
    [Authorize]
    public async Task<IActionResult> GetReport(
        [FromQuery(Name = "report_id")] string reportId = "asset-register",
        CancellationToken cancellationToken = default)
    {
        object rows = reportId switch
        {
            "available-stock" => await db.Assets.Where(asset => asset.PlantId == PlantScope.PlantId &&
                    !asset.IsDeleted && asset.Status == "Available")
                .OrderBy(asset => asset.AssetNumber)
                .Select(asset => new
                {
                    asset.AssetNumber, asset.Name, category = asset.Category.Name, asset.Brand, asset.Model,
                    asset.SerialNumber, plant = asset.Plant.Name,
                    room = asset.Location == null ? null : asset.Location.Room,
                    asset.Condition, asset.PurchaseDate, asset.PurchaseCost
                }).ToListAsync(cancellationToken),
            "assigned-assets" => await db.Assets.Where(asset => asset.PlantId == PlantScope.PlantId &&
                    !asset.IsDeleted && asset.Status == "Assigned")
                .OrderBy(asset => asset.AssignedToEmployeeId)
                .Select(asset => new
                {
                    asset.AssetNumber, asset.Name, category = asset.Category.Name, asset.Brand, asset.Model,
                    assigned_to = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.FullName).FirstOrDefault(),
                    employee_id = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.EmployeeId).FirstOrDefault(),
                    department = db.Employees.Where(employee => employee.Id == asset.AssignedToEmployeeId).Select(employee => employee.Department).FirstOrDefault(),
                    plant = asset.Plant.Name, asset.AssignedDate
                }).ToListAsync(cancellationToken),
            "maintenance-ledger" => await db.MaintenanceTickets.Where(ticket => ticket.Asset.PlantId == PlantScope.PlantId)
                .OrderByDescending(ticket => ticket.ReportedDate)
                .Select(ticket => new
                {
                    ticket_number = ticket.TicketNumber,
                    asset_number = ticket.Asset.AssetNumber,
                    asset_name = ticket.Asset.Name,
                    problem_description = ticket.ProblemDescription,
                    ticket.Priority, ticket.Status, ticket.ReportedDate,
                    completion_date = ticket.CompletionDate,
                    ticket.RepairCost,
                    vendor = ticket.Vendor == null ? null : ticket.Vendor.Name,
                    ticket.SpareParts
                }).ToListAsync(cancellationToken),
            "warranty-expiry" => await GetWarrantyRowsAsync(cancellationToken),
            "procurement-register" => await db.PurchaseOrders.Where(order => order.PlantId == PlantScope.PlantId)
                .OrderByDescending(order => order.OrderDate)
                .Select(order => new
                {
                    po_number = order.PoNumber,
                    vendor = order.Vendor.Name,
                    plant = order.Plant.Name,
                    order.OrderDate,
                    order.ExpectedDeliveryDate,
                    order.TotalAmount,
                    order.Status,
                    order.Notes
                }).ToListAsync(cancellationToken),
            "audit-discrepancies" => await db.AssetAuditItems
                .Where(item => item.AuditSession.PlantId == PlantScope.PlantId &&
                    item.VerificationStatus != "Verified")
                .OrderByDescending(item => item.ScannedAt)
                .Select(item => new
                {
                    item.AuditSession.AuditNumber,
                    audit_title = item.AuditSession.Title,
                    item.Asset.AssetNumber,
                    asset_name = item.Asset.Name,
                    item.VerificationStatus,
                    item.DiscrepancyNotes,
                    item.ScannedAt
                }).ToListAsync(cancellationToken),
            "retired-assets" => await db.AssetDisposals.Where(disposal => disposal.Asset.PlantId == PlantScope.PlantId)
                .OrderByDescending(disposal => disposal.RetirementDate)
                .Select(disposal => new
                {
                    disposal.Asset.AssetNumber,
                    disposal.Asset.Name,
                    disposal.Asset.Brand,
                    disposal.Asset.Model,
                    disposal.RetirementDate,
                    disposal.RetirementReason,
                    disposal.DisposalMethod,
                    disposal.ScrapValue,
                    disposal.DisposalVendor
                }).ToListAsync(cancellationToken),
            _ => await db.Assets.Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted)
                .OrderBy(asset => asset.AssetNumber)
                .Select(asset => new
                {
                    asset.AssetNumber, asset.Name, category = asset.Category.Name, asset.Brand, asset.Model,
                    asset.SerialNumber, plant = asset.Plant.Name, asset.Status, asset.Condition,
                    asset.PurchaseCost, asset.CurrentCustodian
                }).ToListAsync(cancellationToken)
        };
        var count = ((System.Collections.ICollection)rows).Count;
        return Ok(new { report_id = reportId, count, rows });
    }

    private Task<List<object>> GetWarrantyRowsAsync(CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        return db.Assets.Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted &&
                asset.WarrantyExpiry >= today.AddDays(-30) && asset.WarrantyExpiry <= today.AddDays(90))
            .Select(asset => new
            {
                asset.AssetNumber, asset.Name, asset.Brand, asset.Model,
                plant = asset.Plant.Name, asset.WarrantyExpiry,
                vendor = asset.Vendor == null ? null : asset.Vendor.Name,
                days_left = asset.WarrantyExpiry.HasValue
                    ? asset.WarrantyExpiry.Value.DayNumber - today.DayNumber : 0
            })
            .Cast<object>()
            .ToListAsync(cancellationToken);
    }
}
