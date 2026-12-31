using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN,PLANNER")]
[Route("api/jobs")]
public class JobAssignmentController : ControllerBase
{
    private readonly JobAssignmentRepository _assignmentRepository;

    public JobAssignmentController(JobAssignmentRepository assignmentRepository)
    {
        _assignmentRepository = assignmentRepository;
    }

    [HttpPut("{jobId:int}/assign")]
    public async Task<IActionResult> AssignJob(int jobId, [FromBody] AssignJobRequest request)
    {
        if (jobId <= 0 || request.StaffId <= 0)
            return BadRequest(new { message = "Invalid job or staff ID." });

        var actorValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(actorValue, out int actorId) || actorId <= 0)
            return Unauthorized(new { message = "Invalid user identity." });

        bool isAssigned = await _assignmentRepository.AssignJobAsync(
            jobId, request.StaffId, actorId);

        if (!isAssigned)
            return Conflict(new { message = "Job cannot be assigned. Check job status or staff details." });

        return Ok(new { message = "Job assigned successfully." });
    }
}

public class AssignJobRequest
{
    public int StaffId { get; set; }
}
