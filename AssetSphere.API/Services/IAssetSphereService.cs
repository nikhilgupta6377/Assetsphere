namespace AssetSphere.API.Services;

public interface IAssetSphereService
{
    string NewId(string prefix);
    Task<bool> IsChennaiAssetAsync(string id, CancellationToken cancellationToken);
    Task<bool> IsChennaiEmployeeAsync(string id, CancellationToken cancellationToken);
    Task<bool> IsChennaiLocationAsync(string id, CancellationToken cancellationToken);
    Task<bool> IsChennaiDepartmentAsync(string id, CancellationToken cancellationToken);
    Task<bool> IsChennaiLicenseAsync(string id, CancellationToken cancellationToken);
}
