using System.Security.Claims;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Services;

public static class AssetCategoryAccess
{
    public static IQueryable<Asset> ScopeAssets(
        IQueryable<Asset> assets,
        ClaimsPrincipal user,
        ApplicationDbContext db)
    {
        if (!user.IsInRole("IT Manager"))
            return assets;

        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return assets.Where(asset => userId != null &&
            db.UserAssetCategories.Any(assignment =>
                assignment.UserId == userId && assignment.CategoryId == asset.CategoryId));
    }

    public static IQueryable<AssetCategory> ScopeCategories(
        IQueryable<AssetCategory> categories,
        ClaimsPrincipal user,
        ApplicationDbContext db)
    {
        if (!user.IsInRole("IT Manager"))
            return categories;

        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return categories.Where(category => userId != null &&
            db.UserAssetCategories.Any(assignment =>
                assignment.UserId == userId && assignment.CategoryId == category.Id));
    }

    public static Task<bool> CanAccessCategoryAsync(
        ApplicationDbContext db,
        ClaimsPrincipal user,
        string categoryId,
        CancellationToken cancellationToken)
    {
        if (!user.IsInRole("IT Manager"))
            return Task.FromResult(true);

        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return userId is null
            ? Task.FromResult(false)
            : db.UserAssetCategories.AnyAsync(
                assignment => assignment.UserId == userId && assignment.CategoryId == categoryId,
                cancellationToken);
    }
}
