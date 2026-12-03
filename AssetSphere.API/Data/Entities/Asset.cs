using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class Asset
{
    public string Id { get; set; } = null!;

    public string AssetNumber { get; set; } = null!;

    public string? SerialNumber { get; set; }

    public string? Barcode { get; set; }

    public string Name { get; set; } = null!;

    public string CategoryId { get; set; } = null!;

    public string? ModelId { get; set; }

    public string Brand { get; set; } = null!;

    public string Model { get; set; } = null!;

    public string PlantId { get; set; } = null!;

    public string? DepartmentId { get; set; }

    public string? LocationId { get; set; }

    public string? DashboardLocationId { get; set; }

    public string Status { get; set; } = null!;

    public string Condition { get; set; } = null!;

    public DateOnly? PurchaseDate { get; set; }

    public decimal? PurchaseCost { get; set; }

    public string? VendorId { get; set; }

    public string? PoNumber { get; set; }

    public string? InvoiceNumber { get; set; }

    public DateOnly? WarrantyStart { get; set; }

    public DateOnly? WarrantyExpiry { get; set; }

    public string? AmcDetails { get; set; }

    public string? AssignedToEmployeeId { get; set; }

    public DateOnly? AssignedDate { get; set; }

    public string? CurrentCustodian { get; set; }

    public string? ImageUrl { get; set; }

    public string? Description { get; set; }

    public string? QrCodeData { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public bool IsDeleted { get; set; }

    public virtual ICollection<AssetAssignment> AssetAssignments { get; set; } = new List<AssetAssignment>();

    public virtual ICollection<AssetAuditItem> AssetAuditItems { get; set; } = new List<AssetAuditItem>();

    public virtual ICollection<AssetDashboardSubfieldAssignment> DashboardSubfieldAssignments { get; set; } =
        new List<AssetDashboardSubfieldAssignment>();

    public virtual AssetDisposal? AssetDisposal { get; set; }

    public virtual ICollection<AssetRequestAllocation> AssetRequestAllocations { get; set; } = new List<AssetRequestAllocation>();

    public virtual AssetSpecification? AssetSpecification { get; set; }

    public virtual ICollection<AssetTransfer> AssetTransfers { get; set; } = new List<AssetTransfer>();

    public virtual AssetCategory Category { get; set; } = null!;

    public virtual ICollection<LicenseAssignment> LicenseAssignments { get; set; } = new List<LicenseAssignment>();

    public virtual ICollection<LicenseRequest> LicenseRequests { get; set; } = new List<LicenseRequest>();

    public virtual Location? Location { get; set; }

    public virtual AssetDashboardField? DashboardLocation { get; set; }

    public virtual ICollection<MaintenanceTicket> MaintenanceTickets { get; set; } = new List<MaintenanceTicket>();

    public virtual Plant Plant { get; set; } = null!;

    public virtual Vendor? Vendor { get; set; }
}
