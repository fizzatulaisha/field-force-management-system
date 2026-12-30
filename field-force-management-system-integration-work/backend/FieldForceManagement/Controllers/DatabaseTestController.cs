
using Microsoft.AspNetCore.Mvc;
using FieldForceManagement.Data;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DatabaseTestController : ControllerBase
{
    private readonly DbConnectionFactory _connectionFactory;

    public DatabaseTestController(DbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    [HttpGet]
    public async Task<IActionResult> TestConnection()
    {
        try
        {
            using var connection = _connectionFactory.CreateConnection();

            await connection.OpenAsync();

            using var command = new MySqlConnector.MySqlCommand(
                "SELECT 1", connection);

            var result = await command.ExecuteScalarAsync();

            return Ok(new
            {
                message = "MySQL connected successfully!",
                databaseTest = result
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                message = "Database connection failed.",
                error = ex.Message
            });
        }
    }
}
