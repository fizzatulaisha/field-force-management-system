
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
                job_id AS JobId,
                site_id AS SiteId,
                title AS Title,
                description AS Description,
                assigned_to AS AssignedTo,
                scheduled_start AS ScheduledStart,
                scheduled_end AS ScheduledEnd,
                priority AS Priority,
                status AS Status
            FROM jobs
            ORDER BY scheduled_start ASC;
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
                job_id AS JobId,
                site_id AS SiteId,
                title AS Title,
                description AS Description,
                assigned_to AS AssignedTo,
                scheduled_start AS ScheduledStart,
                scheduled_end AS ScheduledEnd,
                priority AS Priority,
                status AS Status
            FROM jobs
            WHERE assigned_to = @StaffId
              AND scheduled_start >= @StartDate
              AND scheduled_start < @EndDate
            ORDER BY scheduled_start ASC;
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
                job_id AS JobId,
                site_id AS SiteId,
                title AS Title,
                description AS Description,
                assigned_to AS AssignedTo,
                scheduled_start AS ScheduledStart,
                scheduled_end AS ScheduledEnd,
                priority AS Priority,
                status AS Status
            FROM jobs
            WHERE scheduled_start >= @StartDate
              AND scheduled_start < @EndDate
              AND (@Status IS NULL OR status = @Status)
            ORDER BY scheduled_start ASC;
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
