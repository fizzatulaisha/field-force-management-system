using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly UserRepository _repository;
    private readonly IPasswordHasher<User> _passwordHasher;

    private static readonly string[] AllowedRoles =
        ["ADMIN", "PLANNER", "FIELD_STAFF"];

    public UserController(
        UserRepository repository,
        IPasswordHasher<User> passwordHasher)
    {
        _repository = repository;
        _passwordHasher = passwordHasher;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var users = await _repository.GetAllAsync();

        return Ok(users.Select(ToResponse));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        if (id <= 0)
            return BadRequest(new { message = "Invalid user ID." });

        var user = await _repository.GetByIdAsync(id);

        if (user == null)
            return NotFound(new { message = "User not found." });

        return Ok(ToResponse(user));
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] CreateUserRequest request)
    {
        string role = request.Role.Trim().ToUpperInvariant();

        if (!AllowedRoles.Contains(role))
        {
            return BadRequest(new
            {
                message = "Role must be ADMIN, PLANNER, or FIELD_STAFF."
            });
        }

        string email = request.Email.Trim().ToLowerInvariant();

        var existingUser = await _repository.GetByEmailAsync(email);

        if (existingUser != null)
            return Conflict(new { message = "Email is already registered." });

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            Phone = request.Phone?.Trim(),
            Role = role
        };

        user.PasswordHash = _passwordHasher.HashPassword(
            user, request.Password);

        int userId = await _repository.CreateAsync(user);

        var createdUser = await _repository.GetByIdAsync(userId);

        return CreatedAtAction(
            nameof(GetById),
            new { id = userId },
            ToResponse(createdUser!));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id, [FromBody] UpdateUserRequest request)
    {
        if (id <= 0)
            return BadRequest(new { message = "Invalid user ID." });

        bool updated = await _repository.UpdateAsync(id, request);

        if (!updated)
            return NotFound(new { message = "Active user not found." });

        var user = await _repository.GetByIdAsync(id);
        return Ok(ToResponse(user!));
    }

    [HttpPatch("{id:int}/deactivate")]
    public async Task<IActionResult> Deactivate(int id)
    {
        if (id <= 0)
            return BadRequest(new { message = "Invalid user ID." });

        bool deactivated = await _repository.DeactivateAsync(id);

        if (!deactivated)
            return NotFound(new { message = "Active user not found." });

        return Ok(new { message = "User deactivated successfully." });
    }

    private static object ToResponse(User user)
    {
        return new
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
        };
    }
}
