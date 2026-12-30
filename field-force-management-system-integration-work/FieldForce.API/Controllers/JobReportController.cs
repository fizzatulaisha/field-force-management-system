
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using MySqlConnector;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/reports")]
[Authorize]
public class JobReportController : ControllerBase
{
    private readonly JobReportRepository _reportRepository;

    public JobReportController(JobReportRepository reportRepository)
    {
        _reportRepository = reportRepository;
    }

    [HttpPost]
public async Task<IActionResult> SubmitReport(
    [FromBody] JobReport report,
    [FromHeader(Name = "Idempotency-Key")] string? requestKey)
    {
        if (report.JobId <= 0)
        {
            return BadRequest("Invalid job ID.");
        }

        var callerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(callerId, out var authenticatedUserId)) return Unauthorized();
        if (!User.IsInRole("FIELD_STAFF") || report.SubmittedBy != authenticatedUserId) return Forbid();

        if (string.IsNullOrWhiteSpace(report.Notes) &&
            string.IsNullOrWhiteSpace(report.PhotoUrl) &&
            string.IsNullOrWhiteSpace(report.SignatureUrl))
        {
            return BadRequest(
                "Report must contain notes, a photo, or a signature.");
        }


        if (string.IsNullOrWhiteSpace(requestKey) ||
            requestKey.Length > 100)
        {
            return BadRequest(
                "A valid Idempotency-Key header is required.");
        }

        try
        {
            int reportId = await _reportRepository.AddAsync(
                report, requestKey);

            return Ok(new
            {
                Message = "Job report submitted successfully.",
                ReportId = reportId
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                Message = ex.Message
            });
        }
        catch (MySqlException ex) when (ex.Number == 1062)
        {
            return Conflict(new
            {
                Message = "A report already exists for this job."
            });
        }
    }

    [Authorize(Roles = "ADMIN,PLANNER")]
    [HttpGet("job/{jobId}")]
    public async Task<IActionResult> GetReports(int jobId)
    {
        if (jobId <= 0)
        {
            return BadRequest("Invalid job ID.");
        }

        var reports =
            await _reportRepository.GetByJobIdAsync(jobId);

        return Ok(reports);
    }
}
