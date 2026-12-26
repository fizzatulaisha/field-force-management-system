
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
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

    public async Task<int> AddAsync(
        JobReport report,
        string requestKey)
    {
        string requestData = JsonSerializer.Serialize(new
        {
            report.JobId,
            report.SubmittedBy,
            report.Notes,
            report.PhotoUrl,
            report.SignatureUrl
        });

        string requestHash = Convert.ToHexString(
            SHA256.HashData(
                Encoding.UTF8.GetBytes(requestData)));

        await using var connection =
            _connectionFactory.CreateConnection();

        await connection.OpenAsync();

        await using var transaction =
            await connection.BeginTransactionAsync();

        try
        {
            const string insertKeySql = """
                INSERT INTO api_idempotency_keys
                (request_key, request_hash)
                VALUES (@RequestKey, @RequestHash)
                ON DUPLICATE KEY UPDATE
                    request_key = request_key;
                """;

            await connection.ExecuteAsync(
                insertKeySql,
                new
                {
                    RequestKey = requestKey,
                    RequestHash = requestHash
                },
                transaction);

            const string getKeySql = """
                SELECT request_hash
                FROM api_idempotency_keys
                WHERE request_key = @RequestKey
                FOR UPDATE;
                """;

            string? existingHash =
                await connection.QuerySingleAsync<string>(
                    getKeySql,
                    new { RequestKey = requestKey },
                    transaction);

            if (existingHash != requestHash)
            {
                throw new InvalidOperationException(
                    "Idempotency key was already used with different report data.");
            }

            const string getReportSql = """
                SELECT report_id
                FROM api_idempotency_keys
                WHERE request_key = @RequestKey;
                """;

            int? existingReportId =
                await connection.QuerySingleOrDefaultAsync<int?>(
                    getReportSql,
                    new { RequestKey = requestKey },
                    transaction);

            if (existingReportId.HasValue)
            {
                await transaction.CommitAsync();
                return existingReportId.Value;
            }

            const string insertReportSql = """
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

            int reportId =
                await connection.ExecuteScalarAsync<int>(
                    insertReportSql,
                    report,
                    transaction);

            const string updateKeySql = """
                UPDATE api_idempotency_keys
                SET report_id = @ReportId
                WHERE request_key = @RequestKey;
                """;

            await connection.ExecuteAsync(
                updateKeySql,
                new
                {
                    ReportId = reportId,
                    RequestKey = requestKey
                },
                transaction);

            await transaction.CommitAsync();

            return reportId;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<IEnumerable<JobReport>> GetByJobIdAsync(
        int jobId)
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
            sql,
            new { JobId = jobId });
    }
}
