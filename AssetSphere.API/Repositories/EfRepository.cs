using AssetSphere.API.Data;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Repositories;

public sealed class EfRepository<TEntity>(ApplicationDbContext db) : IRepository<TEntity>
    where TEntity : class
{
    public IQueryable<TEntity> Query => db.Set<TEntity>().AsNoTracking();

    public async Task AddAsync(TEntity entity, CancellationToken cancellationToken)
    {
        await db.Set<TEntity>().AddAsync(entity, cancellationToken);
    }

    public void Remove(TEntity entity) => db.Set<TEntity>().Remove(entity);

    public Task<int> SaveChangesAsync(CancellationToken cancellationToken) =>
        db.SaveChangesAsync(cancellationToken);
}
