using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class JobCreationRepository
{
    private readonly DbConnectionFactory _connectionFactory;

    public JobCreationRepository(DbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<int> CreateAsync(CreateJobRequest request, int creatorId)
    {
        const string sql = """
            INSERT INTO jobs
            (
                site_id,
                title,
                description,
                assigned_to,
                created_by,
                scheduled_start,
                scheduled_end,
                priority,
                status,
                created_at,
                updated_at
            )
            VALUES
            (
                @SiteId,
                @Title,
                @Description,
                @AssignedTo,
                @CreatorId,
                @ScheduledStart,
                @ScheduledEnd,
                @Priority,
                IF(@AssignedTo IS NULL, 'CREATED', 'ASSIGNED'),
                UTC_TIMESTAMP(),
                UTC_TIMESTAMP()
            );

            SELECT LAST_INSERT_ID();
            """;

        using var connection = _connectionFactory.CreateConnection();

        return await connection.ExecuteScalarAsync<int>(
            sql,
            new
            {
                request.SiteId,
                request.Title,
                request.Description,
                request.AssignedTo,
                CreatorId = creatorId,
                request.ScheduledStart,
                request.ScheduledEnd,
                request.Priority
            });
    }
    public async Task<bool> UpdateAsync(
    int jobId,
    CreateJobRequest request)
{
    using var connection = _connectionFactory.CreateConnection();

    var exists = await connection.ExecuteScalarAsync<int>(
        "SELECT COUNT(*) FROM jobs WHERE job_id = @JobId",
        new { JobId = jobId });

    if (exists == 0)
        return false;

    const string sql = """
        UPDATE jobs
        SET
            site_id = @SiteId,
            title = @Title,
            description = @Description,
            assigned_to = @AssignedTo,
            scheduled_start = @ScheduledStart,
            scheduled_end = @ScheduledEnd,
            priority = @Priority,
            updated_at = UTC_TIMESTAMP()
        WHERE job_id = @JobId;
        """;

    await connection.ExecuteAsync(sql, new
    {
        JobId = jobId,
        request.SiteId,
        request.Title,
        request.Description,
        request.AssignedTo,
        request.ScheduledStart,
        request.ScheduledEnd,
        request.Priority
    });

    return true;
}
}