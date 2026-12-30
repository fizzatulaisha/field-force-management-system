
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = "ADMIN,PLANNER")]
public class UsersController(
    UserRepository repo,
    IPasswordHasher<User> hasher) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await repo.GetAll());
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var user = await repo.Get(id);

        if (user is null)
            return NotFound();

        return Ok(new
        {
            user.UserId,
            user.FullName,
            user.Email,
            user.Phone,
            user.Role,
            user.IsActive,
            user.IsOnDuty,
            user.CreatedAt,
            user.UpdatedAt
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateUserRequest request)
    {
        var role = request.Role.Trim().ToUpperInvariant();

        if (role is not ("ADMIN" or "PLANNER" or "FIELD_STAFF"))
            return BadRequest(new { message = "Invalid role." });

        var email = request.Email.Trim();

        if (await repo.ByEmail(email) is not null)
            return Conflict(new { message = "Email already exists." });

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            Phone = request.Phone,
            Role = role
        };

        user.PasswordHash = hasher.HashPassword(user, request.Password);

        try
        {
            var id = await repo.Create(user);

            return CreatedAtAction(
                nameof(Get),
                new { id },
                new
                {
                    userId = id,
                    user.FullName,
                    user.Email,
                    user.Phone,
                    user.Role
                });
        }
        catch (MySqlException ex) when (ex.Number == 1062)
        {
            return Conflict(new { message = "Email already exists." });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        UpdateUserRequest request)
    {
        return await repo.Update(id, request)
            ? NoContent()
            : NotFound();
    }

    [HttpPatch("{id:int}/activate")]
    public async Task<IActionResult> Activate(int id)
    {
        return await repo.Activate(id) ? NoContent() : NotFound();
    }

    [HttpPatch("{id:int}/deactivate")]
    public async Task<IActionResult> Deactivate(int id)
    {
        return await repo.Deactivate(id)
            ? NoContent()
            : NotFound();
    }
}
