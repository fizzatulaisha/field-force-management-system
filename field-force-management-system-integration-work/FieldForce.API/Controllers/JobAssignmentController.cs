
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/jobs")]
[Authorize(Roles = "ADMIN,PLANNER")]
public class JobAssignmentController : ControllerBase
{
    private readonly JobAssignmentRepository _assignmentRepository;

    public JobAssignmentController(
        JobAssignmentRepository assignmentRepository)
    {
        _assignmentRepository = assignmentRepository;
    }

    [HttpPut("{jobId:int}/assign")]
    public async Task<IActionResult> AssignJob(
        int jobId,
        [FromBody] AssignJobRequest request)
    {
        if (request.StaffId <= 0)
            return BadRequest("Invalid staff ID.");

        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var actorId))
            return Unauthorized();
        request.ChangedBy = actorId;

        bool isAssigned =
            await _assignmentRepository.AssignJobAsync(
                jobId,
                request.StaffId,
                request.ChangedBy);

        if (!isAssigned)
        {
            return Conflict(
                "Job cannot be assigned. Check job status or staff details.");
        }

        return Ok("Job assigned successfully.");
    }
}

public class AssignJobRequest
{
    public int StaffId { get; set; }
    public int ChangedBy { get; set; }
}
