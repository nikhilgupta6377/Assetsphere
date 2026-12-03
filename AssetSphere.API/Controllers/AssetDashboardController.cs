using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/asset-dashboard/locations")]
[Authorize]
public sealed class AssetDashboardController(ApplicationDbContext db) : ControllerBase
{
    private static readonly string[] DashboardStatuses = ["Available", "Assigned"];

    [HttpGet]
    public async Task<IActionResult> GetLocations(
        [FromQuery(Name = "category_id")] string? categoryId,
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(categoryId) || !DashboardStatuses.Contains(status, StringComparer.Ordinal))
            return BadRequest(new { error = "A category and a valid dashboard status are required." });

        if (!await db.AssetCategories.AnyAsync(category => category.Id == categoryId, cancellationToken))
            return NotFound(new { error = "Hardware category was not found." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, categoryId, cancellationToken))
            return NotFound(new { error = "Hardware category was not found." });

        var locations = await db.AssetDashboardFields
            .Where(field => field.CategoryId == categoryId && field.DashboardStatus == status)
            .OrderBy(field => field.Name)
            .Select(field => new { field.Id, field.Name })
            .ToListAsync(cancellationToken);
        var assets = db.Assets.Where(asset =>
            asset.CategoryId == categoryId &&
            asset.PlantId == PlantScope.PlantId &&
            !asset.IsDeleted &&
            asset.Status == status);
        var locationCounts = await assets
            .Where(asset => asset.DashboardLocationId != null)
            .GroupBy(asset => asset.DashboardLocationId!)
            .Select(group => new { LocationId = group.Key, Count = group.Count() })
            .ToDictionaryAsync(item => item.LocationId, item => item.Count, cancellationToken);

        return Ok(new
        {
            locations = locations.Select(location => new
            {
                location.Id,
                location.Name,
                asset_count = locationCounts.GetValueOrDefault(location.Id)
            })
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateLocation(
        [FromBody] CreateLocationRequest request,
        CancellationToken cancellationToken)
    {
        var name = request.Name?.Trim();
        if (string.IsNullOrWhiteSpace(request.CategoryId) ||
            string.IsNullOrWhiteSpace(name) ||
            name.Length > 200 ||
            !DashboardStatuses.Contains(request.Status, StringComparer.Ordinal))
        {
            return BadRequest(new { error = "Category, valid status, and a location name of 1–200 characters are required." });
        }

        if (!await db.AssetCategories.AnyAsync(category => category.Id == request.CategoryId, cancellationToken))
            return NotFound(new { error = "Hardware category was not found." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, request.CategoryId, cancellationToken))
            return NotFound(new { error = "Hardware category was not found." });
        if (await db.AssetDashboardFields.AnyAsync(location =>
                location.CategoryId == request.CategoryId &&
                location.DashboardStatus == request.Status &&
                location.Name == name, cancellationToken))
        {
            return Conflict(new { error = "A location with this name already exists in this dashboard." });
        }

        var location = new AssetDashboardField
        {
            Id = $"dloc-{Guid.NewGuid():N}",
            CategoryId = request.CategoryId,
            DashboardStatus = request.Status!,
            Name = name,
            CreatedAt = DateTime.UtcNow
        };
        db.AssetDashboardFields.Add(location);
        await db.SaveChangesAsync(cancellationToken);

        return StatusCode(StatusCodes.Status201Created, new
        {
            location.Id,
            category_id = location.CategoryId,
            status = location.DashboardStatus,
            location.Name,
            asset_count = await db.Assets.CountAsync(asset =>
                    asset.CategoryId == location.CategoryId &&
                    asset.PlantId == PlantScope.PlantId &&
                    !asset.IsDeleted &&
                    asset.Status == location.DashboardStatus &&
                    asset.DashboardLocationId == location.Id,
                    cancellationToken)
        });
    }

    [HttpGet("{locationId}/assets")]
    public async Task<IActionResult> GetLocationAssets(
        string locationId,
        CancellationToken cancellationToken)
    {
        var location = await db.AssetDashboardFields
            .FirstOrDefaultAsync(item => item.Id == locationId, cancellationToken);
        if (location is null)
            return NotFound(new { error = "Dashboard location was not found." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, location.CategoryId, cancellationToken))
            return NotFound(new { error = "Dashboard location was not found." });
        var assets = db.Assets.Where(asset =>
            asset.CategoryId == location.CategoryId &&
            asset.PlantId == PlantScope.PlantId &&
            !asset.IsDeleted &&
            asset.Status == location.DashboardStatus);
        var assetsHere = await SelectDashboardAssets(assets
                .Where(asset => asset.DashboardLocationId == location.Id)
                .OrderBy(asset => asset.AssetNumber))
            .ToListAsync(cancellationToken);
        var assetsToMove = await SelectDashboardAssets(assets
                .Where(asset => asset.DashboardLocationId == null || asset.DashboardLocationId != location.Id)
                .OrderBy(asset => asset.AssetNumber))
            .ToListAsync(cancellationToken);

        return Ok(new
        {
            location = new { location.Id, location.Name },
            assets = assetsHere,
            movable_assets = assetsToMove
        });
    }

    [HttpPatch("assets/{assetId}/location")]
    [Authorize(Roles = "Admin,IT Manager")]
    public async Task<IActionResult> MoveAssetToLocation(
        string assetId,
        [FromBody] MoveAssetRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.LocationId))
            return BadRequest(new { error = "A destination location is required." });

        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.Id == assetId &&
            item.PlantId == PlantScope.PlantId &&
            !item.IsDeleted,
            cancellationToken);
        if (asset is null)
            return NotFound(new { error = "Asset not found." });
        if (!await AssetCategoryAccess.CanAccessCategoryAsync(db, User, asset.CategoryId, cancellationToken))
            return NotFound(new { error = "Asset not found." });
        if (!DashboardStatuses.Contains(asset.Status, StringComparer.Ordinal))
            return BadRequest(new { error = "Only Available Stock and Assets In Use assets can be moved between dashboard locations." });

        var destination = await db.AssetDashboardFields.FirstOrDefaultAsync(location =>
            location.Id == request.LocationId &&
            location.CategoryId == asset.CategoryId &&
            location.DashboardStatus == asset.Status,
            cancellationToken);
        if (destination is null)
            return BadRequest(new { error = $"The destination must be an {asset.Status} location for this asset's category." });

        var previousLocationId = asset.DashboardLocationId;
        if (previousLocationId == destination.Id)
            return Ok(new { asset_id = asset.Id, location_id = destination.Id });

        asset.DashboardLocationId = destination.Id;
        asset.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            asset_id = asset.Id,
            location_id = destination.Id,
            previous_location_id = previousLocationId
        });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteLocation(string id, CancellationToken cancellationToken)
    {
        var location = await db.AssetDashboardFields
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (location is null)
            return NotFound(new { error = "Dashboard location was not found." });

        db.AssetDashboardFields.Remove(location);
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private static IQueryable<DashboardAssetResponse> SelectDashboardAssets(IQueryable<Asset> assets) =>
        assets.Select(asset => new DashboardAssetResponse(
            asset.Id,
            asset.AssetNumber,
            asset.Name,
            asset.Brand,
            asset.Model,
            asset.DashboardLocationId,
            asset.DashboardLocation == null ? null : asset.DashboardLocation.Name,
            asset.Location == null ? null : asset.Location.Building,
            asset.Location == null ? null : asset.Location.Floor,
            asset.Location == null ? null : asset.Location.Room,
            asset.Location == null ? null : asset.Location.Rack,
            asset.AssetSpecification == null ? null : asset.AssetSpecification.CustomSpecsJson));

    public sealed record CreateLocationRequest(string? CategoryId, string? Status, string? Name);

    public sealed record MoveAssetRequest(string? LocationId);

    public sealed record DashboardAssetResponse(
        string Id,
        string AssetNumber,
        string Name,
        string Brand,
        string Model,
        string? DashboardLocationId,
        string? DashboardLocationName,
        string? LocationBuilding,
        string? LocationFloor,
        string? LocationRoom,
        string? LocationRack,
        string? CustomSpecsJson);
}
