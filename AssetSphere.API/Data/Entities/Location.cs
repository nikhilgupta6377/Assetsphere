using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class Location
{
    public string Id { get; set; } = null!;

    public string PlantId { get; set; } = null!;

    public string Building { get; set; } = null!;

    public string Floor { get; set; } = null!;

    public string Room { get; set; } = null!;

    public string? Rack { get; set; }

    public bool IsStore { get; set; }

    public string? Description { get; set; }

    public virtual ICollection<Asset> Assets { get; set; } = new List<Asset>();

    public virtual Plant Plant { get; set; } = null!;
}
