using System.Security.Claims;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using FieldForceManagement.Data;
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using MySqlConnector;

namespace FieldForceManagement.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN,PLANNER,FIELD_STAFF")]
[Route("api/reports")]
public class JobReportController : ControllerBase
{
    private readonly JobReportRepository _reportRepository;
    private readonly DbConnectionFactory _connectionFactory;

    public JobReportController(
        JobReportRepository reportRepository,
        DbConnectionFactory connectionFactory)
    {
        _reportRepository = reportRepository;
        _connectionFactory = connectionFactory;
    }

    private async Task<int?> GetAssignedStaffId(int jobId)
    {
        await using var connection = _connectionFactory.CreateConnection();
        return await connection.QuerySingleOrDefaultAsync<int?>(
            "SELECT assigned_to FROM jobs WHERE job_id = @JobId",
            new { JobId = jobId });
    }

    private bool TryGetCurrentUserId(out int userId)
    {
        return int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out userId) && userId > 0;
    }

    [HttpPost]
    public async Task<IActionResult> SubmitReport(
        [FromBody] JobReport report,
        [FromHeader(Name = "Idempotency-Key")] string? requestKey)
    {
        if (report.JobId <= 0)
            return BadRequest(new { message = "Invalid job ID." });

        if (!TryGetCurrentUserId(out int userId))
            return Unauthorized(new { message = "Invalid user identity." });

        var assignedStaffId = await GetAssignedStaffId(report.JobId);
        if (assignedStaffId is null)
            return NotFound(new { message = "Job not found." });

        if (User.IsInRole("FIELD_STAFF") && assignedStaffId.Value != userId)
            return Forbid();

        if (string.IsNullOrWhiteSpace(report.Notes) &&
            string.IsNullOrWhiteSpace(report.PhotoUrl) &&
            string.IsNullOrWhiteSpace(report.SignatureUrl))
        {
            return BadRequest(new
            {
                message = "Report must contain notes, a photo, or a signature."
            });
        }

        if (string.IsNullOrWhiteSpace(requestKey) || requestKey.Length > 100)
            return BadRequest(new { message = "A valid Idempotency-Key header is required." });

        // Never trust the submitter ID supplied by the browser.
        report.SubmittedBy = userId;

        try
        {
            int reportId = await _reportRepository.AddAsync(report, requestKey);
            return Ok(new
            {
                Message = "Job report submitted successfully.",
                ReportId = reportId
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { Message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062)
        {
            return Conflict(new { Message = "A report already exists for this job." });
        }
    }

    [HttpGet("job/{jobId:int}")]
    public async Task<IActionResult> GetReports(int jobId)
    {
        if (jobId <= 0)
            return BadRequest(new { message = "Invalid job ID." });

        if (!TryGetCurrentUserId(out int userId))
            return Unauthorized(new { message = "Invalid user identity." });

        var assignedStaffId = await GetAssignedStaffId(jobId);
        if (assignedStaffId is null)
            return NotFound(new { message = "Job not found." });

        if (User.IsInRole("FIELD_STAFF") && assignedStaffId.Value != userId)
            return Forbid();

        var reports = await _reportRepository.GetByJobIdAsync(jobId);
        return Ok(reports);
    }
}
