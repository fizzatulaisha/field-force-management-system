
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/jobs")]
[Authorize(Roles = "ADMIN,PLANNER,FIELD_STAFF")]
public class JobStatusController : ControllerBase
{
    private readonly JobStatusHistoryRepository _historyRepository;
    private readonly DbConnectionFactory _factory;

    public JobStatusController(
        JobStatusHistoryRepository historyRepository,
        DbConnectionFactory factory)
    {
        _historyRepository = historyRepository;
        _factory = factory;
    }

    // Update job status
    [HttpPut("{jobId}/status")]
    public async Task<IActionResult> ChangeStatus(
        int jobId,
        [FromBody] ChangeJobStatusRequest request)
    {
        if (jobId <= 0)
        {
            return BadRequest("Invalid job ID.");
        }

        var callerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(callerId, out var authenticatedUserId))
            return Unauthorized();

        if (User.IsInRole("FIELD_STAFF") && request.ChangedBy != authenticatedUserId)
            return Forbid();

        request.ChangedBy = authenticatedUserId;

        if (User.IsInRole("FIELD_STAFF"))
        {
            await using var db = _factory.CreateConnection();
            var assignedTo = await db.ExecuteScalarAsync<int?>(
                "SELECT assigned_to FROM jobs WHERE job_id=@JobId",
                new { JobId = jobId });
            if (assignedTo != authenticatedUserId) return Forbid();
        }

        if (string.IsNullOrWhiteSpace(request.NewStatus))
        {
            return BadRequest("New status is required.");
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
                return NotFound(result.Message);
            }

            return Conflict(result.Message);
        }

        return Ok(result.Message);
    }

    // Get job status history
    [HttpGet("{jobId}/history")]
    public async Task<IActionResult> GetHistory(int jobId)
    {
        if (jobId <= 0)
        {
            return BadRequest("Invalid job ID.");
        }

        if (User.IsInRole("FIELD_STAFF"))
        {
            var callerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(callerId, out var staffId)) return Unauthorized();
            await using var db = _factory.CreateConnection();
            var assignedTo = await db.ExecuteScalarAsync<int?>(
                "SELECT assigned_to FROM jobs WHERE job_id=@JobId",
                new { JobId = jobId });
            if (assignedTo != staffId) return Forbid();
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
