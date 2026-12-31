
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

    private const string JobSelectSql = """
        SELECT
            j.job_id AS JobId,
            j.site_id AS SiteId,
            j.title AS Title,
            j.description AS Description,
            j.assigned_to AS AssignedTo,
            j.scheduled_start AS ScheduledStart,
            j.scheduled_end AS ScheduledEnd,
            j.priority AS Priority,
            j.status AS Status,
            c.name AS CustomerName,
            s.address AS SiteAddress,
            c.name AS ContactName,
            c.phone AS ContactPhone,
            CONCAT(
                DATE_FORMAT(j.scheduled_start, '%h:%i %p'),
                ' - ',
                DATE_FORMAT(j.scheduled_end, '%h:%i %p')
            ) AS TimeSlot
        FROM jobs j
        LEFT JOIN sites s ON j.site_id = s.site_id
        LEFT JOIN customers c ON s.customer_id = c.customer_id
        """;

    public async Task<IEnumerable<JobScheduleItem>> GetAllJobsAsync()
    {
        var sql = JobSelectSql + "\n" + """
            ORDER BY j.scheduled_start ASC;
            """;

        await using var connection = _connectionFactory.CreateConnection();

        return await connection.QueryAsync<JobScheduleItem>(sql);
    }

    public async Task<IEnumerable<JobScheduleItem>>
        GetStaffJobsByDateAsync(int staffId, DateTime date)
    {
        var sql = JobSelectSql + "\n" + """
            WHERE j.assigned_to = @StaffId
              AND j.scheduled_start >= @StartDate
              AND j.scheduled_start < @EndDate
            ORDER BY j.scheduled_start ASC;
            """;

        await using var connection = _connectionFactory.CreateConnection();

        return await connection.QueryAsync<JobScheduleItem>(
            sql,
            new
            {
                StaffId = staffId,
                StartDate = date.Date,
                EndDate = date.Date.AddDays(1)
            });
    }
    public async Task<int> GetCompletedTodayCountAsync(int staffId)
{
    const string sql = """
        SELECT COUNT(*)
        FROM jobs
        WHERE assigned_to = @StaffId
          AND status = 'COMPLETED'
          AND DATE(updated_at) = CURDATE();
        """;

    await using var connection = _connectionFactory.CreateConnection();

    return await connection.ExecuteScalarAsync<int>(
        sql,
        new { StaffId = staffId }
    );
}

    public async Task<IEnumerable<JobScheduleItem>>
        GetPlannerJobsAsync(DateTime startDate, DateTime endDate, string? status)
    {
        var sql = JobSelectSql + "\n" + """
            WHERE j.scheduled_start >= @StartDate
              AND j.scheduled_start < @EndDate
              AND (@Status IS NULL OR j.status = @Status)
            ORDER BY j.scheduled_start ASC;
            """;

        await using var connection = _connectionFactory.CreateConnection();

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
