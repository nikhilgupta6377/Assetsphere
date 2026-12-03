using System.Security.Claims;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public sealed class UsersController(
    ApplicationDbContext db,
    IActivityService activity) : ControllerBase
{
    private static readonly HashSet<string> AllowedRoles =
    [
        "Admin",
        "IT Supporter",
        "IT Manager"
    ];

    [HttpGet]
    public async Task<IActionResult> GetUsers(CancellationToken cancellationToken)
    {
        var users = await db.Users
            .AsNoTracking()
            .Where(user => user.IsActive)
            .Include(user => user.AssignedCategories)
                .ThenInclude(assignment => assignment.Category)
            .OrderBy(user => user.FullName)
            .ToListAsync(cancellationToken);

        return Ok(new { users = users.Select(ToUserResponse) });
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateUser(
        [FromBody] CreateUserRequest request,
        CancellationToken cancellationToken)
    {
        var employeeId = request.EmployeeId?.Trim().ToUpperInvariant();
        var fullName = request.FullName?.Trim();
        var role = request.Role?.Trim();
        if (string.IsNullOrWhiteSpace(employeeId) ||
            string.IsNullOrWhiteSpace(fullName) ||
            string.IsNullOrWhiteSpace(role))
        {
            return BadRequest(new { error = "Employee ID, full name, and role are required." });
        }
        if (employeeId.Length > 50 || fullName.Length > 150 || !AllowedRoles.Contains(role))
        {
            return BadRequest(new { error = "Employee ID, name, or role is invalid." });
        }

        var passwordError = UserPasswordPolicy.Validate(request.Password);
        if (passwordError is not null)
            return BadRequest(new { error = passwordError });
        if (!string.Equals(request.Password, request.ConfirmPassword, StringComparison.Ordinal))
            return BadRequest(new { error = "Password and confirmation do not match." });

        if (await db.Users.AnyAsync(user => user.EmployeeId == employeeId, cancellationToken))
            return Conflict(new { error = "A user with this employee ID already exists." });

        var categoryIds = request.CategoryIds?.Distinct(StringComparer.OrdinalIgnoreCase).ToArray() ?? [];
        if (role != "IT Manager" && categoryIds.Length > 0)
            return BadRequest(new { error = "Categories can only be assigned to IT Manager users." });

        var categories = await GetRequestedCategoriesAsync(categoryIds, cancellationToken);
        if (categories is null)
            return BadRequest(new { error = "One or more selected categories do not exist." });

        var now = DateTime.UtcNow;
        var user = new User
        {
            Id = $"usr-{Guid.NewGuid():N}",
            EmployeeId = employeeId,
            Email = null,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            FullName = fullName,
            Role = role,
            IsActive = true,
            PlantId = PlantScope.PlantId,
            CreatedAt = now,
            UpdatedAt = now,
            AssignedCategories = categories.Select(category => new UserAssetCategory
            {
                CategoryId = category.Id,
                Category = category,
                CreatedAt = now
            }).ToList()
        };

        var normalizedEmployeeId = employeeId.ToLowerInvariant();
        var employeeExists = await db.Employees.AnyAsync(
            employee => employee.EmployeeId.ToLower() == normalizedEmployeeId,
            cancellationToken);
        if (!employeeExists)
        {
            db.Employees.Add(new Employee
            {
                Id = $"emp-{Guid.NewGuid():N}",
                EmployeeId = employeeId,
                FullName = fullName,
                PlantId = user.PlantId ?? PlantScope.PlantId,
                Designation = role,
                Status = "Active"
            });
        }

        db.Users.Add(user);
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("USER_CREATED", user, "User account created.", cancellationToken);

        return StatusCode(StatusCodes.Status201Created, new { user = ToUserResponse(user) });
    }

    [HttpPut("{id}/categories")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateCategories(
        string id,
        [FromBody] UpdateUserCategoriesRequest request,
        CancellationToken cancellationToken)
    {
        var user = await db.Users
            .Include(candidate => candidate.AssignedCategories)
            .FirstOrDefaultAsync(candidate => candidate.Id == id && candidate.IsActive, cancellationToken);
        if (user is null)
            return NotFound(new { error = "User not found." });
        if (user.Role != "IT Manager")
            return BadRequest(new { error = "Categories can only be assigned to IT Manager users." });

        var categoryIds = request.CategoryIds?.Distinct(StringComparer.OrdinalIgnoreCase).ToArray() ?? [];
        var categories = await GetRequestedCategoriesAsync(categoryIds, cancellationToken);
        if (categories is null)
            return BadRequest(new { error = "One or more selected categories do not exist." });

        db.UserAssetCategories.RemoveRange(user.AssignedCategories);
        var now = DateTime.UtcNow;
        foreach (var category in categories)
        {
            user.AssignedCategories.Add(new UserAssetCategory
            {
                UserId = user.Id,
                CategoryId = category.Id,
                CreatedAt = now
            });
        }
        user.UpdatedAt = now;
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("USER_CATEGORIES_UPDATED", user, "Manager category assignments updated.", cancellationToken);

        user.AssignedCategories = categories.Select(category => new UserAssetCategory
        {
            UserId = user.Id,
            CategoryId = category.Id,
            Category = category,
            CreatedAt = now
        }).ToList();
        return Ok(new { user = ToUserResponse(user) });
    }

    [HttpPut("{id}/password")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ResetPassword(
        string id,
        [FromBody] ResetUserPasswordRequest request,
        CancellationToken cancellationToken)
    {
        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (id == currentUserId)
            return BadRequest(new { error = "Use Change Password to update your own password." });

        var user = await db.Users.FirstOrDefaultAsync(
            candidate => candidate.Id == id && candidate.IsActive,
            cancellationToken);
        if (user is null)
            return NotFound(new { error = "User not found." });

        var passwordError = UserPasswordPolicy.Validate(request.Password);
        if (passwordError is not null)
            return BadRequest(new { error = passwordError });
        if (!string.Equals(request.Password, request.ConfirmPassword, StringComparison.Ordinal))
            return BadRequest(new { error = "Password and confirmation do not match." });

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password!);
        user.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("USER_PASSWORD_RESET", user, "Administrator reset the user password.", cancellationToken);

        return Ok(new { message = "User password reset successfully." });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeactivateUser(string id, CancellationToken cancellationToken)
    {
        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (id == currentUserId)
            return BadRequest(new { error = "You cannot delete your own account." });

        var user = await db.Users.FirstOrDefaultAsync(
            candidate => candidate.Id == id && candidate.IsActive,
            cancellationToken);
        if (user is null)
            return NotFound(new { error = "User not found." });

        if (user.Role == "Admin" && !await db.Users.AnyAsync(
                candidate => candidate.Id != id && candidate.Role == "Admin" && candidate.IsActive,
                cancellationToken))
        {
            return BadRequest(new { error = "The last active administrator cannot be deleted." });
        }

        if (!string.IsNullOrWhiteSpace(user.EmployeeId))
        {
            var normalizedEmployeeId = user.EmployeeId.ToLowerInvariant();
            var employee = await db.Employees.FirstOrDefaultAsync(
                candidate => candidate.EmployeeId.ToLower() == normalizedEmployeeId,
                cancellationToken);
            if (employee is null)
            {
                db.Employees.Add(new Employee
                {
                    Id = $"emp-{Guid.NewGuid():N}",
                    EmployeeId = user.EmployeeId,
                    FullName = user.FullName,
                    PlantId = user.PlantId ?? PlantScope.PlantId,
                    Designation = user.Role,
                    Status = "Inactive"
                });
            }
            else
            {
                employee.Status = "Inactive";
            }
        }

        user.IsActive = false;
        user.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("USER_DEACTIVATED", user, "User account deactivated by an administrator.", cancellationToken);

        return Ok(new { message = "User and linked employee record deactivated successfully." });
    }

    private async Task<List<AssetCategory>?> GetRequestedCategoriesAsync(
        string[] categoryIds,
        CancellationToken cancellationToken)
    {
        var categories = await db.AssetCategories
            .Where(category => categoryIds.Contains(category.Id))
            .OrderBy(category => category.Name)
            .ToListAsync(cancellationToken);
        return categories.Count == categoryIds.Length ? categories : null;
    }

    private async Task LogAsync(
        string action,
        User user,
        string remarks,
        CancellationToken cancellationToken)
    {
        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        await activity.LogAsync(
            actorId,
            User.Identity?.Name ?? actorId,
            action,
            "User",
            user.Id,
            user.EmployeeId,
            remarks: remarks,
            cancellationToken: cancellationToken);
    }

    private static object ToUserResponse(User user) => new
    {
        id = user.Id,
        employee_id = user.EmployeeId,
        full_name = user.FullName,
        role = user.Role,
        email = user.Email,
        created_at = user.CreatedAt,
        category_ids = user.AssignedCategories.Select(assignment => assignment.CategoryId).ToArray(),
        categories = user.AssignedCategories
            .Where(assignment => assignment.Category is not null)
            .Select(assignment => new { category_id = assignment.CategoryId, name = assignment.Category.Name })
            .OrderBy(category => category.name)
            .ToArray()
    };

    public sealed record CreateUserRequest(
        string? EmployeeId,
        string? FullName,
        string? Role,
        string? Password,
        string? ConfirmPassword,
        List<string>? CategoryIds);

    public sealed record UpdateUserCategoriesRequest(List<string>? CategoryIds);

    public sealed record ResetUserPasswordRequest(string? Password, string? ConfirmPassword);
}
