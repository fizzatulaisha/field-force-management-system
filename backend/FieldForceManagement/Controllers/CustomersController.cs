
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/customers")]
[Authorize(Roles = "ADMIN,PLANNER")]
public class CustomersController(CustomerRepository repo) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await repo.GetAll());
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var customer = await repo.Get(id);

        return customer is null ? NotFound() : Ok(customer);
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Create(CreateCustomerRequest request)
    {
        var id = await repo.Create(request);

        return CreatedAtAction(
            nameof(Get),
            new { id },
            new { customerId = id }
        );
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Update(
        int id,
        UpdateCustomerRequest request)
    {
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
