using AssetSphere.API.Data;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/search")]
[Authorize]
public sealed class SearchController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet("global")]
    public async Task<IActionResult> Search([FromQuery] string? q, CancellationToken cancellationToken)
    {
        var term = q?.Trim() ?? string.Empty;
        if (term.Length < 2)
        {
            return Ok(new
            {
                results = new Dictionary<string, object>
                {
                    ["assets"] = Array.Empty<object>(),
                    ["employees"] = Array.Empty<object>(),
                    ["requests"] = Array.Empty<object>(),
                    ["tickets"] = Array.Empty<object>(),
                    ["locations"] = Array.Empty<object>(),
                    ["licenses"] = Array.Empty<object>()
                }
            });
        }
        var assets = await db.Assets.Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted &&
                (asset.AssetNumber.Contains(term) || asset.Name.Contains(term) ||
                 asset.SerialNumber != null && asset.SerialNumber.Contains(term) ||
                 asset.Brand.Contains(term) || asset.Model.Contains(term)))
            .Take(6)
            .Select(asset => new
            {
                asset.Id, asset.AssetNumber, asset.Name, asset.Brand, asset.Model, asset.SerialNumber,
                asset.Status, plant_name = asset.Plant.Name
            }).ToListAsync(cancellationToken);
        var employees = await db.Employees.Where(employee => employee.PlantId == PlantScope.PlantId &&
                employee.Status == "Active" &&
                (employee.FullName.Contains(term) || employee.EmployeeId.Contains(term) ||
                    (employee.Email != null && employee.Email.Contains(term))))
            .Take(5)
            .Select(employee => new
            {
                employee.Id, employee.EmployeeId, employee.FullName, employee.Department, employee.Email,
                plant_name = employee.Plant.Name
            }).ToListAsync(cancellationToken);
        var requests = await db.AssetRequests.Where(request => request.PlantId == PlantScope.PlantId &&
                (request.RequestNumber.Contains(term) || request.RequesterName.Contains(term) || request.Purpose.Contains(term)))
            .Take(5)
            .Select(request => new
            {
                request.Id, request.RequestNumber, request.RequesterName,
                request.Purpose, request.Priority, request.Status
            }).ToListAsync(cancellationToken);
        var tickets = await db.MaintenanceTickets.Where(ticket => ticket.Asset.PlantId == PlantScope.PlantId &&
                (ticket.TicketNumber.Contains(term) || ticket.ProblemDescription.Contains(term) || ticket.Asset.AssetNumber.Contains(term)))
            .Take(5)
            .Select(ticket => new
            {
                ticket.Id, ticket.TicketNumber,
                problem_description = ticket.ProblemDescription,
                ticket.Priority, ticket.Status,
                asset_number = ticket.Asset.AssetNumber
            }).ToListAsync(cancellationToken);
        var locations = await db.Locations.Where(location => location.PlantId == PlantScope.PlantId &&
                (location.Room.Contains(term) || location.Building.Contains(term) || location.Rack != null && location.Rack.Contains(term)))
            .Take(5)
            .Select(location => new
            {
                location.Id, location.Building, location.Floor, location.Room, location.Rack,
                plant_name = location.Plant.Name
            }).ToListAsync(cancellationToken);
        var licenses = await db.SoftwareLicenses.Where(license => license.PlantId == PlantScope.PlantId &&
                !license.IsDeleted &&
                (license.LicenseCode.Contains(term) || license.SoftwareName.Contains(term) ||
                 license.Publisher != null && license.Publisher.Contains(term)))
            .Take(5)
            .Select(license => new
            {
                license.Id, license.LicenseCode, license.SoftwareName, license.Version,
                license.Publisher, license.Status,
                plant_name = license.Plant == null ? null : license.Plant.Name
            }).ToListAsync(cancellationToken);

        return Ok(new
        {
            results = new Dictionary<string, object>
            {
                ["assets"] = assets,
                ["employees"] = employees,
                ["requests"] = requests,
                ["tickets"] = tickets,
                ["locations"] = locations,
                ["licenses"] = licenses
            }
        });
    }
}
