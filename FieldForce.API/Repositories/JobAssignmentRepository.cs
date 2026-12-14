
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

    public async Task<bool> AssignJobAsync(int jobId, int staffId)
    {
        const string sql = """
            UPDATE jobs
            SET assigned_to = @StaffId,
                status = 'ASSIGNED'
            WHERE job_id = @JobId
              AND assigned_to IS NULL
              AND status = 'CREATED';
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        int rowsAffected = await connection.ExecuteAsync(
            sql,
            new
            {
                JobId = jobId,
                StaffId = staffId
            });

        return rowsAffected == 1;
    }
}
