using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class PurchaseOrder
{
    public string Id { get; set; } = null!;

    public string PoNumber { get; set; } = null!;

    public string VendorId { get; set; } = null!;

    public DateOnly OrderDate { get; set; }

    public DateOnly? ExpectedDeliveryDate { get; set; }

    public DateOnly? ActualDeliveryDate { get; set; }

    public decimal TotalAmount { get; set; }

    public string PlantId { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string CreatedByUserId { get; set; } = null!;

    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual Plant Plant { get; set; } = null!;

    public virtual ICollection<PurchaseOrderItem> PurchaseOrderItems { get; set; } = new List<PurchaseOrderItem>();

    public virtual Vendor Vendor { get; set; } = null!;
}
