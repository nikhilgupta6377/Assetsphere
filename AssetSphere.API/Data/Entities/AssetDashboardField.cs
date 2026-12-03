namespace AssetSphere.API.Data.Entities;

public sealed class AssetDashboardField
{
    public string Id { get; set; } = null!;

    public string CategoryId { get; set; } = null!;

    public string DashboardStatus { get; set; } = null!;

    public string Name { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public AssetCategory Category { get; set; } = null!;

    public ICollection<Asset> DashboardAssets { get; set; } = new List<Asset>();

    public ICollection<AssetDashboardSubfield> Subfields { get; set; } = new List<AssetDashboardSubfield>();
}
