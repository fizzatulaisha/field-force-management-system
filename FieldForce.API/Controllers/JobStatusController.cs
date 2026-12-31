using System.Security.Claims;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using FieldForceManagement.Data;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN,PLANNER,FIELD_STAFF")]
[Route("api/jobs")]
public class JobStatusController : ControllerBase
{
    private readonly JobStatusHistoryRepository _historyRepository;
    private readonly DbConnectionFactory _connectionFactory;

    public JobStatusController(
        JobStatusHistoryRepository historyRepository,
        DbConnectionFactory connectionFactory)
    {
        _historyRepository = historyRepository;
        _connectionFactory = connectionFactory;
    }

    [HttpPut("{jobId:int}/status")]
    public async Task<IActionResult> ChangeStatus(
        int jobId,
        [FromBody] ChangeJobStatusRequest request)
    {
        if (jobId <= 0)
            return BadRequest(new { message = "Invalid job ID." });

        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdValue, out int userId) || userId <= 0)
            return Unauthorized(new { message = "Invalid user identity." });

        if (string.IsNullOrWhiteSpace(request.NewStatus))
            return BadRequest(new { message = "New status is required." });

        await using var connection = _connectionFactory.CreateConnection();
        var assignedTo = await connection.QuerySingleOrDefaultAsync<int?>(
            "SELECT assigned_to FROM jobs WHERE job_id = @JobId",
            new { JobId = jobId });

        if (assignedTo is null)
            return NotFound(new { message = "Job not found." });

        if (User.IsInRole("FIELD_STAFF") && assignedTo.Value != userId)
            return Forbid();

        var result = await _historyRepository.ChangeStatusAsync(
            jobId,
            request.NewStatus,
            userId,
            request.Reason);

        if (!result.Success)
        {
            if (result.Message == "Job not found.")
                return NotFound(new { message = result.Message });

            return Conflict(new { message = result.Message });
        }

        return Ok(new { message = result.Message });
    }

    [HttpGet("{jobId:int}/history")]
    public async Task<IActionResult> GetHistory(int jobId)
    {
        if (jobId <= 0)
            return BadRequest(new { message = "Invalid job ID." });

        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdValue, out int userId) || userId <= 0)
            return Unauthorized(new { message = "Invalid user identity." });

        await using var connection = _connectionFactory.CreateConnection();
        var assignedTo = await connection.QuerySingleOrDefaultAsync<int?>(
            "SELECT assigned_to FROM jobs WHERE job_id = @JobId",
            new { JobId = jobId });

        if (assignedTo is null)
            return NotFound(new { message = "Job not found." });

        if (User.IsInRole("FIELD_STAFF") && assignedTo.Value != userId)
            return Forbid();

        var history = await _historyRepository.GetByJobIdAsync(jobId);
        return Ok(history);
    }
}

public class ChangeJobStatusRequest
{
    public string NewStatus { get; set; } = string.Empty;
    public string? Reason { get; set; }
}
