using System.Text;

namespace AssetSphere.API.Services;

public static class UserPasswordPolicy
{
    public static string? Validate(string? password)
    {
        if (string.IsNullOrEmpty(password) || password.Length < 12)
            return "Password must be at least 12 characters long.";

        if (Encoding.UTF8.GetByteCount(password) > 72)
            return "Password must not exceed 72 UTF-8 bytes.";

        return null;
    }
}
