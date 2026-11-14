using AssetSphere.API.Data;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Services;

public sealed class AssetSphereService(ApplicationDbContext db) : IAssetSphereService
{
    public string NewId(string prefix) => $"{prefix}-{Guid.NewGuid():N}";

    public Task<bool> IsChennaiAssetAsync(string id, CancellationToken cancellationToken) =>
        db.Assets.AnyAsync(x => x.Id == id && x.PlantId == PlantScope.PlantId, cancellationToken);

    public Task<bool> IsChennaiEmployeeAsync(string id, CancellationToken cancellationToken) =>
        db.Employees.AnyAsync(x => x.Id == id && x.PlantId == PlantScope.PlantId, cancellationToken);

    public Task<bool> IsChennaiLocationAsync(string id, CancellationToken cancellationToken) =>
        db.Locations.AnyAsync(x => x.Id == id && x.PlantId == PlantScope.PlantId, cancellationToken);

    public Task<bool> IsChennaiDepartmentAsync(string id, CancellationToken cancellationToken) =>
        db.Departments.AnyAsync(x => x.Id == id && x.PlantId == PlantScope.PlantId, cancellationToken);

    public Task<bool> IsChennaiLicenseAsync(string id, CancellationToken cancellationToken) =>
        db.SoftwareLicenses.AnyAsync(x => x.Id == id && x.PlantId == PlantScope.PlantId, cancellationToken);
}
