
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class LocationPingRepository
{
    private readonly DbConnectionFactory _connectionFactory;

    public LocationPingRepository(DbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<bool> AddAsync(LocationPing ping)
    {
        const string sql = """
            INSERT INTO location_pings
            (
                user_id,
                latitude,
                longitude,
                recorded_at,
                received_at
            )
            SELECT
                @UserId,
                @Latitude,
                @Longitude,
                @RecordedAt,
                CURRENT_TIMESTAMP
            FROM users
            WHERE user_id = @UserId
              AND is_on_duty = TRUE;
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        int rows = await connection.ExecuteAsync(sql, ping);

        return rows > 0;
    }

    public async Task<LocationPing?> GetLatestByUserIdAsync(int userId)
    {
        const string sql = """
            SELECT
                lp.ping_id AS PingId,
                lp.user_id AS UserId,
                lp.latitude AS Latitude,
                lp.longitude AS Longitude,
                lp.recorded_at AS RecordedAt,
                lp.received_at AS ReceivedAt
            FROM location_pings lp
            INNER JOIN users u ON lp.user_id = u.user_id
            WHERE lp.user_id = @UserId
              AND u.is_on_duty = TRUE
            ORDER BY lp.recorded_at DESC
            LIMIT 1;
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        return await connection.QuerySingleOrDefaultAsync<LocationPing>(
            sql, new { UserId = userId });
    }
}
