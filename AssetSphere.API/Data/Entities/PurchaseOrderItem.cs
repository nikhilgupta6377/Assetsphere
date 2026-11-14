using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class PurchaseOrderItem
{
    public string Id { get; set; } = null!;

    public string PoId { get; set; } = null!;

    public string CategoryId { get; set; } = null!;

    public string ModelName { get; set; } = null!;

    public int Quantity { get; set; }

    public decimal UnitPrice { get; set; }

    public int ReceivedQuantity { get; set; }

    public virtual AssetCategory Category { get; set; } = null!;

    public virtual PurchaseOrder Po { get; set; } = null!;
}
