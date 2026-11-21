namespace AssetSphere.API.Data.Entities;

public sealed class MaintenanceApprovalSetting
{
    public string PlantId { get; set; } = null!;

    public string ApproverEmail { get; set; } = null!;

    public string? UpdatedByUserId { get; set; }

    public DateTime UpdatedAt { get; set; }
}
