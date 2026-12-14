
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
        const string staffSql = """
            SELECT COUNT(*)
            FROM users
            WHERE user_id = @StaffId
              AND role = 'FIELD_STAFF'
              AND is_active = TRUE;
            """;

        const string assignmentSql = """
            UPDATE jobs
            SET assigned_to = @StaffId,
                status = 'ASSIGNED'
            WHERE job_id = @JobId
              AND assigned_to IS NULL
              AND status = 'CREATED';
            """;

        const string historySql = """
            INSERT INTO job_status_history
            (job_id, old_status, new_status, changed_by, change_reason)
            VALUES
            (@JobId, 'CREATED', 'ASSIGNED', @ChangedBy,
             'Job assigned to field staff');
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        await connection.OpenAsync();

        await using var transaction =
            await connection.BeginTransactionAsync();

        int staffExists = await connection.ExecuteScalarAsync<int>(
            staffSql,
            new { StaffId = staffId },
            transaction);

        if (staffExists == 0)
        {
            await transaction.RollbackAsync();
            return false;
        }

        int rowsAffected = await connection.ExecuteAsync(
            assignmentSql,
            new
            {
                JobId = jobId,
                StaffId = staffId
            },
            transaction);

        if (rowsAffected != 1)
        {
            await transaction.RollbackAsync();
            return false;
        }

        await connection.ExecuteAsync(
            historySql,
            new
            {
                JobId = jobId,
                ChangedBy = changedBy
            },
            transaction);

        await transaction.CommitAsync();

        return true;
    }
}
