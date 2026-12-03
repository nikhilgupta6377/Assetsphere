namespace AssetSphere.API.Data.Entities;

public sealed class AssetDashboardSubfield
{
    public string Id { get; set; } = null!;

    public string FieldId { get; set; } = null!;

    public string Name { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public AssetDashboardField Field { get; set; } = null!;

    public ICollection<AssetDashboardSubfieldAssignment> Assignments { get; set; } =
        new List<AssetDashboardSubfieldAssignment>();
}
