using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AssetCategory
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Code { get; set; } = null!;

    public string Type { get; set; } = null!;

    public string Prefix { get; set; } = null!;

    public string? Description { get; set; }

    public string? Icon { get; set; }

    public virtual ICollection<AssetModel> AssetModels { get; set; } = new List<AssetModel>();

    public virtual ICollection<AssetDashboardField> DashboardFields { get; set; } = new List<AssetDashboardField>();

    public virtual ICollection<AssetRequest> AssetRequests { get; set; } = new List<AssetRequest>();

    public virtual ICollection<Asset> Assets { get; set; } = new List<Asset>();

    public virtual ICollection<UserAssetCategory> AssignedUsers { get; set; } = new List<UserAssetCategory>();

    public virtual ICollection<CategoryTechnicalSpecificationField> TechnicalSpecificationFields { get; set; } =
        new List<CategoryTechnicalSpecificationField>();

    public virtual ICollection<PurchaseOrderItem> PurchaseOrderItems { get; set; } = new List<PurchaseOrderItem>();
}
