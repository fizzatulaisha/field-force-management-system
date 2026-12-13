using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class UserRepository
{
    private readonly DbConnectionFactory _connectionFactory;

    public UserRepository(DbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<IEnumerable<User>> GetAllAsync()
    {
        const string sql = """
            SELECT
                user_id AS UserId,
                full_name AS FullName,
                email AS Email,
                password_hash AS PasswordHash,
                phone AS Phone,
                role AS Role,
                is_active AS IsActive,
                is_on_duty AS IsOnDuty,
                created_at AS CreatedAt,
                updated_at AS UpdatedAt
            FROM users
            ORDER BY user_id DESC;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        return await connection.QueryAsync<User>(sql);
    }

    public async Task<User?> GetByIdAsync(int id)
    {
        const string sql = """
            SELECT
                user_id AS UserId,
                full_name AS FullName,
                email AS Email,
                password_hash AS PasswordHash,
                phone AS Phone,
                role AS Role,
                is_active AS IsActive,
                is_on_duty AS IsOnDuty,
                created_at AS CreatedAt,
                updated_at AS UpdatedAt
            FROM users
            WHERE user_id = @Id;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        return await connection.QuerySingleOrDefaultAsync<User>(
            sql, new { Id = id });
    }

    public async Task<User?> GetByEmailAsync(string email)
    {
        const string sql = """
            SELECT
                user_id AS UserId,
                full_name AS FullName,
                email AS Email,
                password_hash AS PasswordHash,
                phone AS Phone,
                role AS Role,
                is_active AS IsActive,
                is_on_duty AS IsOnDuty,
                created_at AS CreatedAt,
                updated_at AS UpdatedAt
            FROM users
            WHERE email = @Email
            LIMIT 1;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        return await connection.QuerySingleOrDefaultAsync<User>(
            sql, new { Email = email });
    }

    public async Task<int> CreateAsync(User user)
    {
        const string sql = """
            INSERT INTO users
                (full_name, email, password_hash, phone, role)
            VALUES
                (@FullName, @Email, @PasswordHash, @Phone, @Role);

            SELECT LAST_INSERT_ID();
            """;

        await using var connection = _connectionFactory.CreateConnection();
        return await connection.ExecuteScalarAsync<int>(sql, user);
    }

    public async Task<bool> UpdateAsync(
        int id, UpdateUserRequest request)
    {
        const string sql = """
            UPDATE users
            SET full_name = @FullName,
                phone = @Phone,
                updated_at = CURRENT_TIMESTAMP
            WHERE user_id = @Id AND is_active = TRUE;
            """;

        await using var connection = _connectionFactory.CreateConnection();

        int rows = await connection.ExecuteAsync(sql, new
        {
            Id = id,
            request.FullName,
            request.Phone
        });

        return rows > 0;
    }

    public async Task<bool> DeactivateAsync(int id)
    {
        const string sql = """
            UPDATE users
            SET is_active = FALSE,
                is_on_duty = FALSE,
                updated_at = CURRENT_TIMESTAMP
            WHERE user_id = @Id AND is_active = TRUE;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        int rows = await connection.ExecuteAsync(sql, new { Id = id });

        return rows > 0;
    }
}
