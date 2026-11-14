using AssetSphere.API.Data.Entities;

namespace AssetSphere.API.Services;

public interface ITokenService
{
    string Create(User user);
}
