using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/jobs")]
public class JobQueryController : ControllerBase
{
    private readonly JobQueryRepository _jobRepository;

    public JobQueryController(JobQueryRepository jobRepository)
    {
        _jobRepository = jobRepository;
    }

    [Authorize(Roles = "ADMIN,PLANNER")]
    [HttpGet]
    public async Task<IActionResult> GetAllJobs()
    {
        var jobs = await _jobRepository.GetAllJobsAsync();
        return Ok(jobs);
    }

    [Authorize(Roles = "FIELD_STAFF")]
    [HttpGet("staff/{staffId:int}")]
    public async Task<IActionResult> GetStaffJobs(int staffId, [FromQuery] DateTime date)
    {
        if (staffId <= 0)
            return BadRequest(new { message = "Invalid staff ID." });

        if (date == default)
            return BadRequest(new { message = "A valid date is required." });

        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdValue, out int authenticatedUserId) ||
            authenticatedUserId <= 0)
            return Unauthorized(new { message = "Invalid user identity." });

        if (staffId != authenticatedUserId)
            return Forbid();

        var jobs = await _jobRepository.GetStaffJobsByDateAsync(authenticatedUserId, date);
        return Ok(jobs);
    }

    [Authorize(Roles = "ADMIN,PLANNER")]
    [HttpGet("planner")]
    public async Task<IActionResult> GetPlannerJobs(
        [FromQuery] DateTime startDate,
        [FromQuery] DateTime endDate,
        [FromQuery] string? status)
    {
        if (startDate == default || endDate == default)
            return BadRequest(new { message = "Start date and end date are required." });

        if (endDate <= startDate)
            return BadRequest(new { message = "End date must be after start date." });

        var jobs = await _jobRepository.GetPlannerJobsAsync(startDate, endDate, status);
        return Ok(jobs);
    }

    [Authorize(Roles = "FIELD_STAFF")]
    [HttpGet("staff/{staffId:int}/completed-today")]
    public async Task<IActionResult> GetCompletedTodayCount(int staffId)
    {
        if (staffId <= 0)
            return BadRequest(new { message = "Invalid staff ID." });

        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdValue, out int authenticatedUserId) ||
            authenticatedUserId <= 0)
            return Unauthorized(new { message = "Invalid user identity." });

        if (staffId != authenticatedUserId)
            return Forbid();

        var count = await _jobRepository.GetCompletedTodayCountAsync(authenticatedUserId);
        return Ok(new { count });
    }
}
