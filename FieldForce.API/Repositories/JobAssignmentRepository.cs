
using Dapper;
using FieldForceManagement.Data;

namespace FieldForceManagement.Repositories;

public class JobAssignmentRepository
{
    private readonly DbConnectionFactory _connectionFactory;

    public JobAssignmentRepository(DbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<bool> AssignJobAsync(
        int jobId,
        int staffId,
        int changedBy)
    {
        using var db = _connectionFactory.CreateConnection();
        db.Open();

        using var transaction = db.BeginTransaction();

        try
        {
            const string staffSql = """
                SELECT COUNT(*)
                FROM users
                WHERE user_id = @StaffId
                  AND role = 'FIELD_STAFF'
                  AND is_active = 1;
                """;

            var staffExists = await db.ExecuteScalarAsync<int>(
                staffSql,
                new { StaffId = staffId },
                transaction
            );

            if (staffExists == 0)
            {
                transaction.Rollback();
                return false;
            }

            const string jobSql = """
                SELECT status
                FROM jobs
                WHERE job_id = @JobId
                FOR UPDATE;
                """;

            var oldStatus = await db.ExecuteScalarAsync<string?>(
                jobSql,
                new { JobId = jobId },
                transaction
            );

            if (oldStatus == null)
            {
                transaction.Rollback();
                return false;
            }

            const string updateSql = """
                UPDATE jobs
                SET assigned_to = @StaffId,
                    status = 'ASSIGNED',
                    updated_at = CURRENT_TIMESTAMP
                WHERE job_id = @JobId;
                """;

            await db.ExecuteAsync(
                updateSql,
                new { StaffId = staffId, JobId = jobId },
                transaction
            );

            const string historySql = """
                INSERT INTO job_status_history
                (
                    job_id,
                    old_status,
                    new_status,
                    changed_by,
                    change_reason
                )
                VALUES
                (
                    @JobId,
                    @OldStatus,
                    'ASSIGNED',
                    @ChangedBy,
                    'Job assigned or reassigned'
                );
                """;

            await db.ExecuteAsync(
                historySql,
                new
                {
                    JobId = jobId,
                    OldStatus = oldStatus,
                    ChangedBy = changedBy
                },
                transaction
            );

            transaction.Commit();
            return true;
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }
}
