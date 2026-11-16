namespace AssetSphere.API.Data.Entities;

public sealed class TechnicalSpecificationField
{
    public string Id { get; set; } = null!;

    public string FieldKey { get; set; } = null!;

    public string Label { get; set; } = null!;

    public string FieldType { get; set; } = null!;

    public string? OptionsJson { get; set; }

    public bool IsRequired { get; set; }

    public string? ValidationRulesJson { get; set; }

    public int DisplayOrder { get; set; }

    public bool IsEnabled { get; set; }

    public bool IsDeleted { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public ICollection<CategoryTechnicalSpecificationField> Categories { get; set; } =
        new List<CategoryTechnicalSpecificationField>();
}
