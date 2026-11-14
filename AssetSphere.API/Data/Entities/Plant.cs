using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class Plant
{
    public string Id { get; set; } = null!;

    public string Code { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Address { get; set; }

    public string City { get; set; } = null!;

    public string State { get; set; } = null!;

    public string? ContactPerson { get; set; }

    public string? Phone { get; set; }

    public virtual ICollection<AssetAssignment> AssetAssignments { get; set; } = new List<AssetAssignment>();

    public virtual ICollection<AssetRequest> AssetRequests { get; set; } = new List<AssetRequest>();

    public virtual ICollection<AssetTransfer> AssetTransferFromPlants { get; set; } = new List<AssetTransfer>();

    public virtual ICollection<AssetTransfer> AssetTransferToPlants { get; set; } = new List<AssetTransfer>();

    public virtual ICollection<Asset> Assets { get; set; } = new List<Asset>();

    public virtual ICollection<AuditSession> AuditSessions { get; set; } = new List<AuditSession>();

    public virtual ICollection<Department> Departments { get; set; } = new List<Department>();

    public virtual ICollection<Employee> Employees { get; set; } = new List<Employee>();

    public virtual ICollection<LicenseAssignment> LicenseAssignments { get; set; } = new List<LicenseAssignment>();

    public virtual ICollection<LicenseRequest> LicenseRequests { get; set; } = new List<LicenseRequest>();

    public virtual ICollection<Location> Locations { get; set; } = new List<Location>();

    public virtual ICollection<PurchaseOrder> PurchaseOrders { get; set; } = new List<PurchaseOrder>();

    public virtual ICollection<SoftwareLicense> SoftwareLicenses { get; set; } = new List<SoftwareLicense>();

    public virtual ICollection<User> Users { get; set; } = new List<User>();
}
