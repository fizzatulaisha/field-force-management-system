using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class SiteRepository(DbConnectionFactory factory)
{
    private const string Columns = "site_id SiteId, customer_id CustomerId, site_name SiteName, address Address, latitude Latitude, longitude Longitude, is_active IsActive, created_at CreatedAt, updated_at UpdatedAt";

    public async Task<IEnumerable<Site>> GetAll()
    {
        using var db = factory.CreateConnection();
        return await db.QueryAsync<Site>($"SELECT {Columns} FROM sites");
    }

    public async Task<Site?> Get(int id)
    {
        using var db = factory.CreateConnection();
        return await db.QuerySingleOrDefaultAsync<Site>(
            $"SELECT {Columns} FROM sites WHERE site_id=@id",
            new { id });
    }

    public async Task<int> Create(CreateSiteRequest r)
    {
        using var db = factory.CreateConnection();
        return await db.ExecuteScalarAsync<int>(
            "INSERT INTO sites(customer_id,site_name,address,latitude,longitude,is_active,created_at,updated_at) VALUES(@CustomerId,@SiteName,@Address,@Latitude,@Longitude,1,UTC_TIMESTAMP(),UTC_TIMESTAMP()); SELECT LAST_INSERT_ID();",
            r);
    }

    public async Task<bool> Update(int id, UpdateSiteRequest r)
    {
        using var db = factory.CreateConnection();
        return await db.ExecuteAsync(
            "UPDATE sites SET customer_id=@CustomerId,site_name=@SiteName,address=@Address,latitude=@Latitude,longitude=@Longitude,updated_at=UTC_TIMESTAMP() WHERE site_id=@id AND is_active=1",
            new { id, r.CustomerId, r.SiteName, r.Address, r.Latitude, r.Longitude }) == 1;
    }

    public async Task<bool> Deactivate(int id)
    {
        using var db = factory.CreateConnection();
        return await db.ExecuteAsync(
            "UPDATE sites SET is_active=0,updated_at=UTC_TIMESTAMP() WHERE site_id=@id",
            new { id }) == 1;
    }
}
