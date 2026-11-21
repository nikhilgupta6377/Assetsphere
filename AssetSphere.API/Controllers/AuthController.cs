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
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrEmpty(request.Password))
        {
            return BadRequest(new { error = "Email and password are required" });
        }

        var user = await db.Users
            .Include(candidate => candidate.Plant)
            .FirstOrDefaultAsync(candidate => candidate.Email.ToLower() == request.Email.Trim().ToLower(), cancellationToken);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { error = "Invalid email or password" });
        }

        if (user.PlantId != PlantScope.PlantId &&
            !(user.PlantId is null && (user.Role == "Super Admin" || user.Role == "Approver")))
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
                (candidate.PlantId == PlantScope.PlantId ||
                 (candidate.PlantId == null && (candidate.Role == "Super Admin" || candidate.Role == "Approver"))))
            .Select(candidate => new
            {
                candidate.Id,
                candidate.Email,
                candidate.FullName,
                candidate.Role,
                candidate.PlantId,
                candidate.DepartmentId,
                PlantName = candidate.Plant == null ? null : candidate.Plant.Name,
                PlantCode = candidate.Plant == null ? null : candidate.Plant.Code
            })
            .FirstOrDefaultAsync(cancellationToken);
        return user is null ? NotFound(new { error = "User not found." }) : Ok(new { user });
    }

    private static object SafeUser(User user) => new
    {
        user.Id,
        user.Email,
        user.FullName,
        user.Role,
        user.PlantId,
        user.DepartmentId,
        PlantName = user.Plant?.Name,
        PlantCode = user.Plant?.Code
    };

    public sealed record LoginRequest(string Email, string Password);
}
