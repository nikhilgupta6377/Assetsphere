using System.ComponentModel.DataAnnotations;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/technical-specifications")]
[Authorize]
public sealed class TechnicalSpecificationsController(ITechnicalSpecificationService specifications) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<TechnicalSpecificationFieldResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<TechnicalSpecificationFieldResponse>>> GetFields(
        [FromQuery(Name = "category_id"), Required] string categoryId,
        CancellationToken cancellationToken) =>
        Ok(await specifications.GetFieldsAsync(categoryId, cancellationToken));

    [HttpGet("{id}")]
    [ProducesResponseType(typeof(TechnicalSpecificationFieldResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TechnicalSpecificationFieldResponse>> GetField(
        string id,
        [FromQuery(Name = "category_id"), Required] string categoryId,
        CancellationToken cancellationToken)
    {
        var field = await specifications.GetFieldAsync(id, categoryId, cancellationToken);
        return field is null ? NotFound() : Ok(field);
    }

    [HttpPost]
    [Authorize(Roles = "Super Admin,IT Administrator")]
    [ProducesResponseType(typeof(TechnicalSpecificationFieldResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<TechnicalSpecificationFieldResponse>> CreateField(
        [FromBody] CreateTechnicalSpecificationFieldRequest request,
        CancellationToken cancellationToken)
    {
        var result = await specifications.CreateFieldAsync(ToInput(request), cancellationToken);
        if (result.Error is not null)
            return BadRequest(new { error = result.Error });

        return CreatedAtAction(nameof(GetField), new
        {
            id = result.Field!.Id,
            category_id = result.Field.CategoryId
        }, result.Field);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Super Admin,IT Administrator")]
    [ProducesResponseType(typeof(TechnicalSpecificationFieldResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TechnicalSpecificationFieldResponse>> UpdateField(
        string id,
        [FromBody] UpdateTechnicalSpecificationFieldRequest request,
        CancellationToken cancellationToken)
    {
        var result = await specifications.UpdateFieldAsync(id, ToInput(request), cancellationToken);
        if (result.Field is null)
            return result.Error is null ? NotFound() : BadRequest(new { error = result.Error });
        return Ok(result.Field);
    }

    [HttpPatch("{id}/enabled")]
    [Authorize(Roles = "Super Admin,IT Administrator")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetEnabled(
        string id,
        [FromBody] SetTechnicalSpecificationFieldEnabledRequest request,
        CancellationToken cancellationToken)
    {
        var updated = await specifications.SetEnabledAsync(
            id, request.CategoryId, request.IsEnabled, cancellationToken);
        return updated ? NoContent() : NotFound();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Super Admin,IT Administrator")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteField(
        string id,
        [FromQuery(Name = "category_id"), Required] string categoryId,
        CancellationToken cancellationToken)
    {
        var deleted = await specifications.DeleteFieldAsync(id, categoryId, cancellationToken);
        return deleted ? NoContent() : NotFound();
    }

    private static TechnicalSpecificationFieldInput ToInput(
        CreateTechnicalSpecificationFieldRequest request) =>
        new(request.CategoryId, request.Label, request.FieldType, request.Options, request.IsRequired,
            request.ValidationRules, request.DisplayOrder, request.IsEnabled);

    private static TechnicalSpecificationFieldInput ToInput(
        UpdateTechnicalSpecificationFieldRequest request) =>
        new(request.CategoryId, request.Label, request.FieldType, request.Options, request.IsRequired,
            request.ValidationRules, request.DisplayOrder, request.IsEnabled);
}

/// <summary>Payload for creating a configurable technical specification field.</summary>
public sealed record CreateTechnicalSpecificationFieldRequest
{
    /// <summary>Category whose asset forms will show this field.</summary>
    [Required, StringLength(50)]
    public required string CategoryId { get; init; }

    /// <summary>Label shown beside the value in asset forms and details.</summary>
    [Required, StringLength(200, MinimumLength = 1)]
    public required string Label { get; init; }

    /// <summary>One of Text, Number, Dropdown, Date, or Checkbox.</summary>
    [Required, StringLength(20)]
    public required string FieldType { get; init; }

    /// <summary>Allowed values when the field type is Dropdown.</summary>
    public string[]? Options { get; init; }

    /// <summary>Whether asset forms require a value.</summary>
    public bool IsRequired { get; init; }

    /// <summary>Optional type-specific validation settings.</summary>
    public TechnicalSpecificationValidationRules? ValidationRules { get; init; }

    /// <summary>Sort order used by asset forms and details.</summary>
    [Range(0, 100000)]
    public int DisplayOrder { get; init; }

    /// <summary>Whether the field is available on asset forms.</summary>
    public bool IsEnabled { get; init; } = true;
}

/// <summary>Payload for updating a configurable technical specification field.</summary>
public sealed record UpdateTechnicalSpecificationFieldRequest
{
    /// <summary>Category-specific field configuration being updated.</summary>
    [Required, StringLength(50)]
    public required string CategoryId { get; init; }

    /// <summary>Label shown beside the value in asset forms and details.</summary>
    [Required, StringLength(200, MinimumLength = 1)]
    public required string Label { get; init; }

    /// <summary>One of Text, Number, Dropdown, Date, or Checkbox.</summary>
    [Required, StringLength(20)]
    public required string FieldType { get; init; }

    /// <summary>Allowed values when the field type is Dropdown.</summary>
    public string[]? Options { get; init; }

    /// <summary>Whether asset forms require a value.</summary>
    public bool IsRequired { get; init; }

    /// <summary>Optional type-specific validation settings.</summary>
    public TechnicalSpecificationValidationRules? ValidationRules { get; init; }

    /// <summary>Sort order used by asset forms and details.</summary>
    [Range(0, 100000)]
    public int DisplayOrder { get; init; }

    /// <summary>Whether the field is available on asset forms.</summary>
    public bool IsEnabled { get; init; } = true;
}

/// <summary>Payload for enabling or disabling a technical specification field.</summary>
public sealed record SetTechnicalSpecificationFieldEnabledRequest
{
    /// <summary>Category whose field assignment should be enabled or disabled.</summary>
    [Required, StringLength(50)]
    public required string CategoryId { get; init; }

    /// <summary>Whether the field should appear on asset forms.</summary>
    public bool IsEnabled { get; init; }
}
