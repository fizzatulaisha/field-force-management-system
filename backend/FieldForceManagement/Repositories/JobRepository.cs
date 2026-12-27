using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class JobRepository(DbConnectionFactory factory)
{
    private const string Columns="job_id JobId,site_id SiteId,title Title,description Description,assigned_to AssignedTo,created_by CreatedBy,scheduled_start ScheduledStart,scheduled_end ScheduledEnd,priority Priority,status Status,created_at CreatedAt,updated_at UpdatedAt";
    public async Task<IEnumerable<Job>> GetAll() {
        using var db=factory.CreateConnection();
        return await db.QueryAsync<Job>($"SELECT {Columns} FROM jobs");
    }
    public async Task<Job?> Get(int id) {
        using var db=factory.CreateConnection();
        return await db.QuerySingleOrDefaultAsync<Job>($"SELECT {Columns} FROM jobs WHERE job_id=@id",new{id});
    }
    public async Task<int> Create(CreateJobRequest r,int creatorId) {
        using var db=factory.CreateConnection();
       return await db.ExecuteScalarAsync<int>(
    "INSERT INTO jobs(site_id,title,description,assigned_to,created_by,scheduled_start,scheduled_end,priority,status,created_at,updated_at) VALUES(@SiteId,@Title,@Description,@AssignedTo,@CreatorId,@ScheduledStart,@ScheduledEnd,@Priority,IF(@AssignedTo IS NULL,'CREATED','ASSIGNED'),UTC_TIMESTAMP(),UTC_TIMESTAMP()); SELECT LAST_INSERT_ID();",
    new
    {
        r.SiteId,
        r.Title,
        r.Description,
        r.AssignedTo,
        CreatorId = creatorId,
        r.ScheduledStart,
        r.ScheduledEnd,
        r.Priority
    });
    }
    public async Task<bool> Assign(int id,int userId) {
        using var db=factory.CreateConnection();
        return await db.ExecuteAsync("UPDATE jobs SET assigned_to=@userId,status='ASSIGNED',updated_at=UTC_TIMESTAMP() WHERE job_id=@id AND status IN ('CREATED','ASSIGNED')",new{id,userId})==1;
    }
    public async Task<bool> Update(int id,CreateJobRequest r) {
        using var db=factory.CreateConnection();
        return await db.ExecuteAsync("UPDATE jobs SET site_id=@SiteId,title=@Title,description=@Description,scheduled_start=@ScheduledStart,scheduled_end=@ScheduledEnd,priority=@Priority,updated_at=UTC_TIMESTAMP() WHERE job_id=@id AND status IN ('CREATED','ASSIGNED')",new{id,r.SiteId,r.Title,r.Description,r.ScheduledStart,r.ScheduledEnd,r.Priority})==1;
    }
    public async Task<bool> Delete(int id) {
        using var db=factory.CreateConnection();
        return await db.ExecuteAsync("DELETE FROM jobs WHERE job_id=@id AND status='CREATED'",new{id})==1;
    }
}
