
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class DashboardRepository
{
    private readonly DbConnectionFactory _connectionFactory;

    public DashboardRepository(DbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<DashboardStats> GetDashboardStatsAsync()
    {
        const string sql = """
            SELECT
                COUNT(*) AS TotalJobs,

                COALESCE(SUM(status = 'CREATED'), 0) AS CreatedJobs,

                COALESCE(SUM(status = 'ASSIGNED'), 0) AS AssignedJobs,

                COALESCE(SUM(status = 'STARTED'), 0) AS StartedJobs,

                COALESCE(SUM(status = 'COMPLETED'), 0) AS CompletedJobs,

                COALESCE(SUM(status = 'FAILED'), 0) AS FailedJobs,

                (
                    SELECT COUNT(*)
                    FROM users
                    WHERE role = 'FIELD_STAFF'
                      AND is_active = TRUE
                      AND is_on_duty = TRUE
                ) AS ActiveFieldStaff

            FROM jobs;
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        return await connection.QuerySingleAsync<DashboardStats>(sql);
    }
}
