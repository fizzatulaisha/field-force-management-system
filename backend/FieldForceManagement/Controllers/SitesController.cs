
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/sites")]
[Authorize(Roles = "ADMIN,PLANNER")]
public class SitesController(
    SiteRepository repo,
    DbConnectionFactory factory) : ControllerBase
{
    private async Task<bool> CustomerExists(int id)
    {
        using var db = factory.CreateConnection();

        return await db.ExecuteScalarAsync<int>(
            """
            SELECT COUNT(*)
            FROM customers
            WHERE customer_id = @id AND is_active = 1
            """,
            new { id }) > 0;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await repo.GetAll());
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var site = await repo.Get(id);

        return site is null ? NotFound() : Ok(site);
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Create(CreateSiteRequest request)
    {
        if (!await CustomerExists(request.CustomerId))
            return BadRequest(new { message = "Active customer not found." });

        var id = await repo.Create(request);

        return CreatedAtAction(
            nameof(Get),
            new { id },
            new { siteId = id });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Update(
        int id,
        UpdateSiteRequest request)
    {
        if (!await CustomerExists(request.CustomerId))
            return BadRequest(new { message = "Active customer not found." });

        return await repo.Update(id, request)
            ? NoContent()
            : NotFound();
    }

    [HttpPatch("{id:int}/deactivate")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Deactivate(int id)
    {
        return await repo.Deactivate(id)
            ? NoContent()
            : NotFound();
    }
}
