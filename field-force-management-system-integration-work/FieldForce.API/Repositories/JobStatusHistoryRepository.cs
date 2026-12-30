
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;
using FieldForceManagement.Services;

namespace FieldForceManagement.Repositories;

public class JobStatusHistoryRepository
{
    private readonly DbConnectionFactory _connectionFactory;
    private readonly JobStatusService _statusService;

    public JobStatusHistoryRepository(
        DbConnectionFactory connectionFactory,
        JobStatusService statusService)
    {
        _connectionFactory = connectionFactory;
        _statusService = statusService;
    }

    // Add a new status history record
    public async Task<int> AddAsync(JobStatusHistory history)
    {
        const string sql = """
            INSERT INTO job_status_history
            (
                job_id,
                old_status,
                new_status,
                changed_by,
                change_reason,
                changed_at
            )
            VALUES
            (
                @JobId,
                @OldStatus,
                @NewStatus,
                @ChangedBy,
                @ChangeReason,
                CURRENT_TIMESTAMP
            );

            SELECT LAST_INSERT_ID();
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        return await connection.ExecuteScalarAsync<int>(sql, history);
    }

    // Get all history records of a specific job
    public async Task<IEnumerable<JobStatusHistory>>
        GetByJobIdAsync(int jobId)
    {
        const string sql = """
            SELECT
                history_id AS HistoryId,
                job_id AS JobId,
                old_status AS OldStatus,
                new_status AS NewStatus,
                changed_by AS ChangedBy,
                change_reason AS ChangeReason,
                changed_at AS ChangedAt
            FROM job_status_history
            WHERE job_id = @JobId
            ORDER BY changed_at ASC;
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        return await connection.QueryAsync<JobStatusHistory>(
            sql, new { JobId = jobId });
    }

    // Validate and update job status with history
    public async Task<(bool Success, string Message)> ChangeStatusAsync(
        int jobId,
        string newStatus,
        int changedBy,
        string? reason)
    {
        await using var connection =
            _connectionFactory.CreateConnection();

        await connection.OpenAsync();

        await using var transaction =
            await connection.BeginTransactionAsync();

        try
        {
            const string getStatusSql = """
                SELECT status
                FROM jobs
                WHERE job_id = @JobId
                FOR UPDATE;
                """;

            string? currentStatus =
                await connection.QuerySingleOrDefaultAsync<string>(
                    getStatusSql,
                    new { JobId = jobId },
                    transaction);

            if (currentStatus == null)
            {
                await transaction.RollbackAsync();
                return (false, "Job not found.");
            }

            if (string.Equals(currentStatus, newStatus, StringComparison.OrdinalIgnoreCase))
            {
                await transaction.CommitAsync();
                return (true, "Job already has the requested status.");
            }

            bool allowed = _statusService.CanTransition(
                currentStatus,
                newStatus,
                reason,
                out string errorMessage);

            if (!allowed)
            {
                await transaction.RollbackAsync();
                return (false, errorMessage);
            }

            const string updateSql = """
                UPDATE jobs
                SET status = @NewStatus,
                    updated_at = CURRENT_TIMESTAMP
                WHERE job_id = @JobId
                  AND status = @CurrentStatus;
                """;

            int rows = await connection.ExecuteAsync(
                updateSql,
                new
                {
                    JobId = jobId,
                    CurrentStatus = currentStatus,
                    NewStatus = newStatus.ToUpper()
                },
                transaction);

            if (rows == 0)
            {
                await transaction.RollbackAsync();
                return (false,
                    "Job status was changed by another request.");
            }

            const string historySql = """
                INSERT INTO job_status_history
                (
                    job_id,
                    old_status,
                    new_status,
                    changed_by,
                    change_reason,
                    changed_at
                )
                VALUES
                (
                    @JobId,
                    @OldStatus,
                    @NewStatus,
                    @ChangedBy,
                    @Reason,
                    CURRENT_TIMESTAMP
                );
                """;

            await connection.ExecuteAsync(
                historySql,
                new
                {
                    JobId = jobId,
                    OldStatus = currentStatus,
                    NewStatus = newStatus.ToUpper(),
                    ChangedBy = changedBy,
                    Reason = reason
                },
                transaction);

            await transaction.CommitAsync();

            return (true, "Job status updated successfully.");
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }
}
