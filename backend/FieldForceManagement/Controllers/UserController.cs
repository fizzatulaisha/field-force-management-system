using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace FieldForceManagement.Controllers;

[ApiController, Route("api/users"), Authorize(Roles="ADMIN")]
public class UsersController(UserRepository repo,IPasswordHasher<User> hasher) : ControllerBase
{
    [HttpGet] public async Task<IActionResult> GetAll()=>Ok(await repo.GetAll());
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) {
        var u=await repo.Get(id); return u is null?NotFound():Ok(new{u.UserId,u.FullName,u.Email,u.Phone,u.Role,u.IsActive,u.IsOnDuty,u.CreatedAt,u.UpdatedAt});
    }
    [HttpPost] public async Task<IActionResult> Create(CreateUserRequest r) {
        var role=r.Role.Trim().ToUpperInvariant();
        if(role is not ("ADMIN" or "PLANNER" or "FIELD_STAFF")) return BadRequest(new{message="Invalid role."});
        if(await repo.ByEmail(r.Email.Trim()) is not null) return Conflict(new{message="Email already exists."});
        var u=new User{FullName=r.FullName.Trim(),Email=r.Email.Trim(),Phone=r.Phone,Role=role};
        u.PasswordHash=hasher.HashPassword(u,r.Password);
        try {
            var id=await repo.Create(u);
            return CreatedAtAction(nameof(Get),new{id},new{userId=id,u.FullName,u.Email,u.Phone,u.Role});
        } catch(MySqlConnector.MySqlException ex) when(ex.Number==1062) {
            return Conflict(new{message="Email already exists."});
        }
    }
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id,UpdateUserRequest r)
        => await repo.Update(id,r)?NoContent():NotFound();
    [HttpPatch("{id:int}/deactivate")] public async Task<IActionResult> Deactivate(int id)
        => await repo.Deactivate(id)?NoContent():NotFound();
}
