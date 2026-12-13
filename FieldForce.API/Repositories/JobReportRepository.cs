
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class JobReportRepository
{
    private readonly DbConnectionFactory _connectionFactory;

    public JobReportRepository(DbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<int> AddAsync(JobReport report)
    {
        const string sql = """
            INSERT INTO job_reports
            (
                job_id,
                submitted_by,
                notes,
                photo_url,
                signature_url,
                submitted_at
            )
            VALUES
            (
                @JobId,
                @SubmittedBy,
                @Notes,
                @PhotoUrl,
                @SignatureUrl,
                CURRENT_TIMESTAMP
            );

            SELECT LAST_INSERT_ID();
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        return await connection.ExecuteScalarAsync<int>(sql, report);
    }

    public async Task<IEnumerable<JobReport>> GetByJobIdAsync(int jobId)
    {
        const string sql = """
            SELECT
                report_id AS ReportId,
                job_id AS JobId,
                submitted_by AS SubmittedBy,
                notes AS Notes,
                photo_url AS PhotoUrl,
                signature_url AS SignatureUrl,
                submitted_at AS SubmittedAt
            FROM job_reports
            WHERE job_id = @JobId
            ORDER BY submitted_at DESC;
            """;

        await using var connection =
            _connectionFactory.CreateConnection();

        return await connection.QueryAsync<JobReport>(
            sql, new { JobId = jobId });
    }
}
