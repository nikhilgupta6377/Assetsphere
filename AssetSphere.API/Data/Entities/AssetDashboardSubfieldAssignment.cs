namespace AssetSphere.API.Data.Entities;

public sealed class AssetDashboardSubfieldAssignment
{
    public string AssetId { get; set; } = null!;

    public string SubfieldId { get; set; } = null!;

    public Asset Asset { get; set; } = null!;

    public AssetDashboardSubfield Subfield { get; set; } = null!;
}
