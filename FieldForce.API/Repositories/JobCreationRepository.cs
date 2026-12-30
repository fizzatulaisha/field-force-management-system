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
}