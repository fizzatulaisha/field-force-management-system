using System.Security.Claims;
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FieldForceManagement.Controllers;

[ApiController,Route("api/jobs"),Authorize(Roles="ADMIN,PLANNER")]
public class JobsController(JobRepository repo,DbConnectionFactory factory):ControllerBase
{
    private async Task<bool> SiteExists(int id) {
        using var db=factory.CreateConnection();
        return await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM sites WHERE site_id=@id AND is_active=1",new{id})>0;
    }
    private async Task<bool> FieldStaffExists(int id) {
        using var db=factory.CreateConnection();
        return await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM users WHERE user_id=@id AND role='FIELD_STAFF' AND is_active=1",new{id})>0;
    }
    [HttpGet] public async Task<IActionResult> GetAll()=>Ok(await repo.GetAll());
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) {
        var j=await repo.Get(id);return j is null?NotFound():Ok(j);
    }
    [HttpPost] public async Task<IActionResult> Create(CreateJobRequest r) {
        if(r.ScheduledEnd<=r.ScheduledStart)return BadRequest(new{message="Scheduled end must be after start."});
        if(!await SiteExists(r.SiteId))return BadRequest(new{message="Active site not found."});
        if(r.AssignedTo.HasValue && !await FieldStaffExists(r.AssignedTo.Value))return BadRequest(new{message="Active field staff user not found."});
        var creator=int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var id=await repo.Create(r,creator);return CreatedAtAction(nameof(Get),new{id},new{jobId=id});
    }
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id,CreateJobRequest r) {
        if(r.ScheduledEnd<=r.ScheduledStart)return BadRequest(new{message="Scheduled end must be after start."});
        if(!await SiteExists(r.SiteId))return BadRequest(new{message="Active site not found."});
        if(r.AssignedTo.HasValue && !await FieldStaffExists(r.AssignedTo.Value))return BadRequest(new{message="Active field staff user not found."});
        return await repo.Update(id,r)?NoContent():Conflict(new{message="Job not found or no longer editable."});
    }
    [HttpPatch("{id:int}/assign")] public async Task<IActionResult> Assign(int id,AssignJobRequest r) {
        if(!await FieldStaffExists(r.UserId))return BadRequest(new{message="Active field staff user not found."});
        return await repo.Assign(id,r.UserId)?NoContent():Conflict(new{message="Job not found or cannot be assigned in its current state."});
    }
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id)
        =>await repo.Delete(id)?NoContent():Conflict(new{message="Only CREATED jobs can be deleted."});
}
