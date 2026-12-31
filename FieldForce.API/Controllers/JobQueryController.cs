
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

    [HttpGet("staff/{staffId}")]
    public async Task<IActionResult> GetStaffJobs(
        int staffId,
        [FromQuery] DateTime date)
    {
        if (staffId <= 0)
            return BadRequest("Invalid staff ID.");

        if (date == default)
            return BadRequest("A valid date is required.");

        var jobs = await _jobRepository.GetStaffJobsByDateAsync(
            staffId, date);

        return Ok(jobs);
    }

    [HttpGet("planner")]
    public async Task<IActionResult> GetPlannerJobs(
        [FromQuery] DateTime startDate,
        [FromQuery] DateTime endDate,
        [FromQuery] string? status)
    {
        if (startDate == default || endDate == default)
            return BadRequest("Start date and end date are required.");

        if (endDate <= startDate)
            return BadRequest("End date must be after start date.");

        var jobs = await _jobRepository.GetPlannerJobsAsync(
            startDate, endDate, status);

        return Ok(jobs);
    }
    [HttpGet("staff/{staffId}/completed-today")]
public async Task<IActionResult> GetCompletedTodayCount(int staffId)
{
    if (staffId <= 0)
        return BadRequest("Invalid staff ID.");

    var count = await _jobRepository.GetCompletedTodayCountAsync(staffId);

    return Ok(new { count });
}
}
