using MySqlConnector;

namespace FieldForceManagement.Data;

public sealed class DbConnectionFactory(IConfiguration configuration)
{
    private readonly string _connectionString =
        configuration.GetConnectionString("DefaultConnection")
        ?? throw new InvalidOperationException("DefaultConnection is missing.");

    public MySqlConnection CreateConnection() => new(_connectionString);
}
