using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AssetModel
{
    public string Id { get; set; } = null!;

    public string CategoryId { get; set; } = null!;

    public string Brand { get; set; } = null!;

    public string ModelName { get; set; } = null!;

    public string? Manufacturer { get; set; }

    public string? DefaultSpecsJson { get; set; }

    public virtual AssetCategory Category { get; set; } = null!;
}
