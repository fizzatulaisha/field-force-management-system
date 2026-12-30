
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class JobQueryRepository
{
    private readonly DbConnectionFactory _connectionFactory;

    public JobQueryRepository(DbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    // Get all jobs for Admin
    public async Task<IEnumerable<JobScheduleItem>> GetAllJobsAsync()
    {
        const string sql = """
            SELECT
                j.job_id AS JobId,
                j.site_id AS SiteId,
                s.address AS SiteAddress,
                c.name AS CustomerName,
                c.phone AS ContactPhone,
                j.title AS Title,
                j.description AS Description,
                j.assigned_to AS AssignedTo,
                j.scheduled_start AS ScheduledStart,
                j.scheduled_end AS ScheduledEnd,
                j.priority AS Priority,
                j.status AS Status
            FROM jobs j
            INNER JOIN sites s ON s.site_id = j.site_id
            INNER JOIN customers c ON c.customer_id = s.customer_id
            ORDER BY j.scheduled_start ASC;
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        return await connection.QueryAsync<JobScheduleItem>(sql);
    }

    // Get jobs assigned to a staff member on a specific date
    public async Task<IEnumerable<JobScheduleItem>>
        GetStaffJobsByDateAsync(int staffId, DateTime date)
    {
        const string sql = """
            SELECT
                j.job_id AS JobId,
                j.site_id AS SiteId,
                s.address AS SiteAddress,
                c.name AS CustomerName,
                c.phone AS ContactPhone,
                j.title AS Title,
                j.description AS Description,
                j.assigned_to AS AssignedTo,
                j.scheduled_start AS ScheduledStart,
                j.scheduled_end AS ScheduledEnd,
                j.priority AS Priority,
                j.status AS Status
            FROM jobs j
            INNER JOIN sites s ON s.site_id = j.site_id
            INNER JOIN customers c ON c.customer_id = s.customer_id
            WHERE j.assigned_to = @StaffId
              AND j.scheduled_start >= @StartDate
              AND j.scheduled_start < @EndDate
            ORDER BY j.scheduled_start ASC;
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        return await connection.QueryAsync<JobScheduleItem>(
            sql,
            new
            {
                StaffId = staffId,
                StartDate = date.Date,
                EndDate = date.Date.AddDays(1)
            });
    }

    // Get jobs for planner using date range and optional status
    public async Task<IEnumerable<JobScheduleItem>>
        GetPlannerJobsAsync(
            DateTime startDate,
            DateTime endDate,
            string? status)
    {
        const string sql = """
            SELECT
                j.job_id AS JobId,
                j.site_id AS SiteId,
                s.address AS SiteAddress,
                c.name AS CustomerName,
                c.phone AS ContactPhone,
                j.title AS Title,
                j.description AS Description,
                j.assigned_to AS AssignedTo,
                j.scheduled_start AS ScheduledStart,
                j.scheduled_end AS ScheduledEnd,
                j.priority AS Priority,
                j.status AS Status
            FROM jobs j
            INNER JOIN sites s ON s.site_id = j.site_id
            INNER JOIN customers c ON c.customer_id = s.customer_id
            WHERE j.scheduled_start >= @StartDate
              AND j.scheduled_start < @EndDate
              AND (@Status IS NULL OR j.status = @Status)
            ORDER BY j.scheduled_start ASC;
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        return await connection.QueryAsync<JobScheduleItem>(
            sql,
            new
            {
                StartDate = startDate,
                EndDate = endDate,
                Status = string.IsNullOrWhiteSpace(status)
                    ? null
                    : status.ToUpper()
            });
    }
}
