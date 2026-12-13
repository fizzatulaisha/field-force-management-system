
using Microsoft.AspNetCore.Mvc;
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/reports")]
public class JobReportController : ControllerBase
{
    private readonly JobReportRepository _reportRepository;

    public JobReportController(JobReportRepository reportRepository)
    {
        _reportRepository = reportRepository;
    }

    // Submit a job report
    [HttpPost]
    public async Task<IActionResult> SubmitReport(
        [FromBody] JobReport report)
    {
        if (report.JobId <= 0)
        {
            return BadRequest("Invalid job ID.");
        }

        if (report.SubmittedBy <= 0)
        {
            return BadRequest("Invalid user ID.");
        }

        if (string.IsNullOrWhiteSpace(report.Notes) &&
            string.IsNullOrWhiteSpace(report.PhotoUrl) &&
            string.IsNullOrWhiteSpace(report.SignatureUrl))
        {
            return BadRequest(
                "Report must contain notes, a photo, or a signature.");
        }

        int reportId = await _reportRepository.AddAsync(report);

        return Ok(new
        {
            Message = "Job report submitted successfully.",
            ReportId = reportId
        });
    }

    // Get all reports for a specific job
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
