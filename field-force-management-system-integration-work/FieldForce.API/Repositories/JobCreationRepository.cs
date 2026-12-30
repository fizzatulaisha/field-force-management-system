using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class JobCreationRepository
{
    private sealed class ExistingJobState
    {
        public string Status { get; set; } = string.Empty;
        public int? AssignedTo { get; set; }
    }

    private readonly DbConnectionFactory _connectionFactory;

    public JobCreationRepository(DbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<int> CreateAsync(CreateJobRequest request, int creatorId)
    {
        const string insertSql = """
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

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync();
        await using var transaction = await connection.BeginTransactionAsync();

        try
        {
            var jobId = await connection.ExecuteScalarAsync<int>(
                insertSql,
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
                },
                transaction);

            if (request.AssignedTo.HasValue)
            {
                await connection.ExecuteAsync(
                    """
                    INSERT INTO job_status_history
                        (job_id, old_status, new_status, changed_by, change_reason, changed_at)
                    VALUES
                        (@JobId, 'CREATED', 'ASSIGNED', @CreatorId,
                         'Job created with a field staff assignment', UTC_TIMESTAMP());
                    """,
                    new { JobId = jobId, CreatorId = creatorId },
                    transaction);
            }

            await transaction.CommitAsync();
            return jobId;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }
    public async Task<bool> UpdateAsync(int jobId, CreateJobRequest request, int changedBy)
    {
        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync();
        await using var transaction = await connection.BeginTransactionAsync();

        try
        {
            var current = await connection.QuerySingleOrDefaultAsync<ExistingJobState>(
                "SELECT status AS Status, assigned_to AS AssignedTo FROM jobs WHERE job_id=@JobId FOR UPDATE",
                new { JobId = jobId }, transaction);

            if (current is null || string.IsNullOrWhiteSpace(current.Status) ||
                current.Status is "STARTED" or "COMPLETED" or "FAILED")
            {
                await transaction.RollbackAsync();
                return false;
            }

            if (current.AssignedTo.HasValue && !request.AssignedTo.HasValue)
            {
                await transaction.RollbackAsync();
                return false;
            }

            var nextStatus = request.AssignedTo.HasValue ? "ASSIGNED" : "CREATED";
            var assignmentChanged = current.AssignedTo != request.AssignedTo;

            await connection.ExecuteAsync(
                """
                UPDATE jobs
                SET site_id=@SiteId, title=@Title, description=@Description,
                    assigned_to=@AssignedTo, scheduled_start=@ScheduledStart,
                    scheduled_end=@ScheduledEnd, priority=@Priority,
                    status=@NextStatus, updated_at=UTC_TIMESTAMP()
                WHERE job_id=@JobId
                """,
                new
                {
                    JobId = jobId,
                    request.SiteId,
                    request.Title,
                    request.Description,
                    request.AssignedTo,
                    request.ScheduledStart,
                    request.ScheduledEnd,
                    request.Priority,
                    NextStatus = nextStatus
                }, transaction);

            if (assignmentChanged)
            {
                await connection.ExecuteAsync(
                    """
                    INSERT INTO job_status_history
                        (job_id, old_status, new_status, changed_by, change_reason, changed_at)
                    VALUES
                        (@JobId, @OldStatus, @NewStatus, @ChangedBy, @Reason, UTC_TIMESTAMP())
                    """,
                    new
                    {
                        JobId = jobId,
                        OldStatus = current.Status,
                        NewStatus = nextStatus,
                        ChangedBy = changedBy,
                        Reason = current.AssignedTo.HasValue ? "Job reassigned to another field staff member" : "Job assigned during edit"
                    }, transaction);
            }

            await transaction.CommitAsync();
            return true;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

}
