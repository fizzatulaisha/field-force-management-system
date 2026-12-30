using System.Security.Claims;
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/jobs")]
[Authorize(Roles = "ADMIN,PLANNER")]
public class JobsController(
    JobCreationRepository repo,
    DbConnectionFactory factory) : ControllerBase
{
    private async Task<bool> SiteExists(int id)
    {
        using var db = factory.CreateConnection();

        return await db.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM sites WHERE site_id=@id AND is_active=1",
            new { id }) > 0;
    }

    private async Task<bool> FieldStaffExists(int id)
    {
        using var db = factory.CreateConnection();

        return await db.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM users WHERE user_id=@id AND role='FIELD_STAFF' AND is_active=1",
            new { id }) > 0;
    }

    [HttpPut("{jobId:int}")]
    public async Task<IActionResult> Update(int jobId, CreateJobRequest request)
    {
        if (jobId <= 0) return BadRequest(new { message = "Invalid job ID." });
        if (request.ScheduledEnd <= request.ScheduledStart)
            return BadRequest(new { message = "Scheduled end must be after start." });

        var priority = request.Priority?.ToUpperInvariant();
        if (priority is null || !new[] { "LOW", "MEDIUM", "HIGH", "URGENT" }.Contains(priority))
            return BadRequest(new { message = "Invalid priority." });
        request.Priority = priority;

        if (!await SiteExists(request.SiteId))
            return BadRequest(new { message = "Active site not found." });
        if (request.AssignedTo.HasValue && !await FieldStaffExists(request.AssignedTo.Value))
            return BadRequest(new { message = "Active field staff user not found." });

        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var actorId))
            return Unauthorized();

        var updated = await repo.UpdateAsync(jobId, request, actorId);
        return updated ? NoContent() : Conflict(new { message = "Only created or assigned jobs can be edited. An assigned job cannot be unassigned." });
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateJobRequest request)
    {
        if (request.ScheduledEnd <= request.ScheduledStart)
        {
            return BadRequest(new
            {
                message = "Scheduled end must be after start."
            });
        }

        var priority = request.Priority?.ToUpperInvariant();

if (priority is null ||
    !new[] { "LOW", "MEDIUM", "HIGH", "URGENT" }.Contains(priority))
        {
            return BadRequest(new
            {
                message = "Invalid priority."
            });
        }

        request.Priority = priority;

        if (!await SiteExists(request.SiteId))
        {
            return BadRequest(new
            {
                message = "Active site not found."
            });
        }

        if (request.AssignedTo.HasValue &&
            !await FieldStaffExists(request.AssignedTo.Value))
        {
            return BadRequest(new
            {
                message = "Active field staff user not found."
            });
        }

        var creatorIdValue = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!int.TryParse(creatorIdValue, out var creatorId))
        {
            return Unauthorized();
        }

        var jobId = await repo.CreateAsync(request, creatorId);

        return StatusCode(StatusCodes.Status201Created, new { jobId });
    }
}