namespace AssetSphere.API.Data.Entities;

public class UserAssetCategory
{
    public string UserId { get; set; } = null!;

    public string CategoryId { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public virtual User User { get; set; } = null!;

    public virtual AssetCategory Category { get; set; } = null!;
}
