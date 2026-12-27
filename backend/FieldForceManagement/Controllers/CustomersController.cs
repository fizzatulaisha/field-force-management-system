
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/customers")]
[Authorize(Roles = "ADMIN")]
public class CustomersController(CustomerRepository repo) : ControllerBase
{
    // GET: api/customers
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await repo.GetAll());
    }

    // GET: api/customers/5
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var customer = await repo.Get(id);

        return customer is null
            ? NotFound()
            : Ok(customer);
    }

    // POST: api/customers
    [HttpPost]
    public async Task<IActionResult> Create(CreateCustomerRequest request)
    {
        var id = await repo.Create(request);

        return CreatedAtAction(
            nameof(Get),
            new { id },
            new { customerId = id }
        );
    }

    // PUT: api/customers/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        UpdateCustomerRequest request)
    {
        return await repo.Update(id, request)
            ? NoContent()
            : NotFound();
    }

    // PATCH: api/customers/5/deactivate
    [HttpPatch("{id:int}/deactivate")]
    public async Task<IActionResult> Deactivate(int id)
    {
        return await repo.Deactivate(id)
            ? NoContent()
            : NotFound();
    }
}
