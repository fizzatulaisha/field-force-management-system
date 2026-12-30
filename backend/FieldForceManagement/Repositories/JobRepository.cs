
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class JobRepository(DbConnectionFactory factory)
{
    private const string JobQuery = """
        SELECT
            j.job_id AS JobId,
            j.site_id AS SiteId,
            j.title AS Title,
            j.description AS Description,
            j.assigned_to AS AssignedTo,
            j.created_by AS CreatedBy,
            j.scheduled_start AS ScheduledStart,
            j.scheduled_end AS ScheduledEnd,
            j.priority AS Priority,
            j.status AS Status,
            j.created_at AS CreatedAt,
            j.updated_at AS UpdatedAt,
            s.site_name AS SiteName,
            s.address AS SiteAddress,
            c.name AS CustomerName,
            assigned_user.full_name AS AssignedStaffName,
            creator.full_name AS CreatedByName
        FROM jobs j
        INNER JOIN sites s ON s.site_id = j.site_id
        INNER JOIN customers c ON c.customer_id = s.customer_id
        LEFT JOIN users assigned_user ON assigned_user.user_id = j.assigned_to
        LEFT JOIN users creator ON creator.user_id = j.created_by
        """;

    public async Task<IEnumerable<Job>> GetAll()
    {
        using var db = factory.CreateConnection();

        return await db.QueryAsync<Job>(
            JobQuery + " ORDER BY j.scheduled_start DESC");
    }

    public async Task<Job?> Get(int id)
    {
        using var db = factory.CreateConnection();

        return await db.QuerySingleOrDefaultAsync<Job>(
            JobQuery + " WHERE j.job_id = @id",
            new { id });
    }

    public async Task<int> Create(CreateJobRequest request, int creatorId)
    {
        using var db = factory.CreateConnection();

        const string sql = """
            INSERT INTO jobs
            (
                site_id, title, description, assigned_to, created_by,
                scheduled_start, scheduled_end, priority, status,
                created_at, updated_at
            )
            VALUES
            (
                @SiteId, @Title, @Description, @AssignedTo, @CreatorId,
                @ScheduledStart, @ScheduledEnd, @Priority,
                IF(@AssignedTo IS NULL, 'CREATED', 'ASSIGNED'),
                UTC_TIMESTAMP(), UTC_TIMESTAMP()
            );

            SELECT LAST_INSERT_ID();
            """;

        return await db.ExecuteScalarAsync<int>(sql, new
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

    public async Task<bool> Assign(int id, int userId)
    {
        using var db = factory.CreateConnection();

        const string sql = """
            UPDATE jobs
            SET assigned_to = @userId,
                status = 'ASSIGNED',
                updated_at = UTC_TIMESTAMP()
            WHERE job_id = @id
              AND status IN ('CREATED', 'ASSIGNED')
            """;

        return await db.ExecuteAsync(sql, new { id, userId }) == 1;
    }

    public async Task<bool> Update(int id, CreateJobRequest request)
    {
        using var db = factory.CreateConnection();

        const string sql = """
            UPDATE jobs
            SET site_id = @SiteId,
                title = @Title,
                description = @Description,
                scheduled_start = @ScheduledStart,
                scheduled_end = @ScheduledEnd,
                priority = @Priority,
                updated_at = UTC_TIMESTAMP()
            WHERE job_id = @id
              AND status IN ('CREATED', 'ASSIGNED')
            """;

        return await db.ExecuteAsync(sql, new
        {
            id,
            request.SiteId,
            request.Title,
            request.Description,
            request.ScheduledStart,
            request.ScheduledEnd,
            request.Priority
        }) == 1;
    }

    public async Task<bool> Delete(int id)
    {
        using var db = factory.CreateConnection();

        const string sql = """
            DELETE FROM jobs
            WHERE job_id = @id AND status = 'CREATED'
            """;

        return await db.ExecuteAsync(sql, new { id }) == 1;
    }
}
