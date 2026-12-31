
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Authorize]
[Route("api/jobs")]
public class JobStatusController : ControllerBase
{
    private readonly JobStatusHistoryRepository _historyRepository;

    public JobStatusController(
        JobStatusHistoryRepository historyRepository)
    {
        _historyRepository = historyRepository;
    }

    // Update job status
    [HttpPut("{jobId}/status")]
    public async Task<IActionResult> ChangeStatus(
        int jobId,
        [FromBody] ChangeJobStatusRequest request)
    {
        if (jobId <= 0)
        {
            return BadRequest(new { message = "Invalid job ID." });
        }

        if (request.ChangedBy <= 0)
        {
            return BadRequest(new { message = "Invalid user ID." });
        }

        if (string.IsNullOrWhiteSpace(request.NewStatus))
        {
            return BadRequest(new { message = "New status is required." });
        }

        var result = await _historyRepository.ChangeStatusAsync(
            jobId,
            request.NewStatus,
            request.ChangedBy,
            request.Reason
        );

        if (!result.Success)
        {
            if (result.Message == "Job not found.")
            {
                return NotFound(new { message = result.Message });
            }

            return Conflict(new { message = result.Message });
        }

        return Ok(new { message = result.Message });
    }

    // Get job status history
    [HttpGet("{jobId}/history")]
    public async Task<IActionResult> GetHistory(int jobId)
    {
        if (jobId <= 0)
        {
            return BadRequest("Invalid job ID.");
        }

        var history =
            await _historyRepository.GetByJobIdAsync(jobId);

        return Ok(history);
    }
}

public class ChangeJobStatusRequest
{
    public string NewStatus { get; set; } = string.Empty;

    public int ChangedBy { get; set; }

    public string? Reason { get; set; }
}
