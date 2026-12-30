using System.Security.Claims;
using Dapper;
using FieldForceManagement.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/users/{userId:int}/duty")]
[Authorize(Roles = "FIELD_STAFF")]
public class DutyController(DbConnectionFactory factory) : ControllerBase
{
    [HttpPut]
    public async Task<IActionResult> SetDuty(int userId, [FromBody] DutyRequest request)
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(claim, out var callerId)) return Unauthorized();
        if (callerId != userId) return Forbid();

        using var db = factory.CreateConnection();
        var changed = await db.ExecuteAsync(
            "UPDATE users SET is_on_duty=@OnDuty, updated_at=UTC_TIMESTAMP() WHERE user_id=@UserId AND is_active=1 AND role='FIELD_STAFF'",
            new { OnDuty = request.OnDuty, UserId = userId });

        return changed == 1 ? Ok(new { userId, isOnDuty = request.OnDuty }) : NotFound();
    }
}

public sealed class DutyRequest
{
    public bool OnDuty { get; set; }
}
