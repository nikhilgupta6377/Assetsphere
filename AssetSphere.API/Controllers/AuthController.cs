using System.Security.Claims;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    ApplicationDbContext db,
    ITokenService tokens,
    IActivityService activity) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        var employeeId = request.EmployeeId?.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(employeeId) || string.IsNullOrEmpty(request.Password))
        {
            return BadRequest(new { error = "Employee ID and password are required." });
        }

        var user = await db.Users
            .Include(candidate => candidate.Plant)
            .Include(candidate => candidate.AssignedCategories)
            .FirstOrDefaultAsync(candidate => candidate.EmployeeId == employeeId && candidate.IsActive, cancellationToken);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { error = "Invalid employee ID or password." });
        }

        if (user.PlantId != PlantScope.PlantId &&
            !(user.PlantId is null && user.Role == "Admin"))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "This account is not authorized for the Chennai-only system." });
        }

        await activity.LogAsync(
            user.Id,
            user.FullName,
            "USER_LOGIN",
            "User",
            user.Id,
            user.Email,
            remarks: $"User logged in with role: {user.Role} ({user.Plant?.Name ?? "Chennai Plant"})",
            cancellationToken: cancellationToken);

        return Ok(new
        {
            token = tokens.Create(user),
            user = SafeUser(user)
        });
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordRequest request,
        CancellationToken cancellationToken)
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var user = await db.Users.FirstOrDefaultAsync(
            candidate => candidate.Id == id && candidate.IsActive,
            cancellationToken);
        if (user is null)
        {
            return Unauthorized(new { error = "An active user account is required." });
        }

        if (string.IsNullOrEmpty(request.CurrentPassword) ||
            !BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
        {
            return BadRequest(new { error = "Current password is incorrect." });
        }

        var passwordError = UserPasswordPolicy.Validate(request.NewPassword);
        if (passwordError is not null)
        {
            return BadRequest(new { error = passwordError });
        }
        if (!string.Equals(request.NewPassword, request.ConfirmPassword, StringComparison.Ordinal))
        {
            return BadRequest(new { error = "New password and confirmation do not match." });
        }
        if (BCrypt.Net.BCrypt.Verify(request.NewPassword, user.PasswordHash))
        {
            return BadRequest(new { error = "Choose a password different from your current password." });
        }

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword!);
        user.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await activity.LogAsync(
            user.Id,
            user.FullName,
            "USER_PASSWORD_CHANGED",
            "User",
            user.Id,
            user.EmployeeId,
            remarks: "User changed their password.",
            cancellationToken: cancellationToken);

        return Ok(new { message = "Password changed successfully." });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> GetCurrentUser(CancellationToken cancellationToken)
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(id))
        {
            return Unauthorized(new { error = "Authentication is required." });
        }

        var user = await db.Users
            .Where(candidate => candidate.Id == id &&
                candidate.IsActive &&
                (candidate.PlantId == PlantScope.PlantId ||
                 (candidate.PlantId == null && candidate.Role == "Admin")))
            .Select(candidate => new
            {
                candidate.Id,
                candidate.EmployeeId,
                candidate.Email,
                candidate.FullName,
                candidate.Role,
                candidate.PlantId,
                candidate.DepartmentId,
                category_ids = candidate.AssignedCategories.Select(assignment => assignment.CategoryId).ToArray(),
                PlantName = candidate.Plant == null ? null : candidate.Plant.Name,
                PlantCode = candidate.Plant == null ? null : candidate.Plant.Code
            })
            .FirstOrDefaultAsync(cancellationToken);
        return user is null ? NotFound(new { error = "User not found." }) : Ok(new { user });
    }

    private static object SafeUser(User user) => new
    {
        user.Id,
        user.EmployeeId,
        user.Email,
        user.FullName,
        user.Role,
        user.PlantId,
        user.DepartmentId,
        category_ids = user.AssignedCategories.Select(assignment => assignment.CategoryId).ToArray(),
        PlantName = user.Plant?.Name,
        PlantCode = user.Plant?.Code
    };

    public sealed record LoginRequest(string? EmployeeId, string? Password);

    public sealed record ChangePasswordRequest(
        string? CurrentPassword,
        string? NewPassword,
        string? ConfirmPassword);
}
