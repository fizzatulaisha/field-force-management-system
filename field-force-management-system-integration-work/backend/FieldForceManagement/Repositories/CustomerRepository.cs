using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class CustomerRepository(DbConnectionFactory factory)
{
    public async Task<IEnumerable<Customer>> GetAll() {
        using var db=factory.CreateConnection();
        return await db.QueryAsync<Customer>("SELECT customer_id CustomerId,name Name,email Email,phone Phone,address Address,is_active IsActive,created_at CreatedAt,updated_at UpdatedAt FROM customers");
    }
    public async Task<Customer?> Get(int id) {
        using var db=factory.CreateConnection();
        return await db.QuerySingleOrDefaultAsync<Customer>("SELECT customer_id CustomerId,name Name,email Email,phone Phone,address Address,is_active IsActive,created_at CreatedAt,updated_at UpdatedAt FROM customers WHERE customer_id=@id",new{id});
    }
    public async Task<int> Create(CreateCustomerRequest r) {
        using var db=factory.CreateConnection();
        return await db.ExecuteScalarAsync<int>("INSERT INTO customers(name,email,phone,address,is_active,created_at,updated_at) VALUES(@Name,@Email,@Phone,@Address,1,UTC_TIMESTAMP(),UTC_TIMESTAMP()); SELECT LAST_INSERT_ID();",r);
    }
    public async Task<bool> Update(int id,UpdateCustomerRequest r) {
        using var db=factory.CreateConnection();
        return await db.ExecuteAsync("UPDATE customers SET name=@Name,email=@Email,phone=@Phone,address=@Address,updated_at=UTC_TIMESTAMP() WHERE customer_id=@id AND is_active=1",new{id,r.Name,r.Email,r.Phone,r.Address})==1;
    }
    public async Task<bool> Deactivate(int id) {
        using var db=factory.CreateConnection();
        return await db.ExecuteAsync("UPDATE customers SET is_active=0,updated_at=UTC_TIMESTAMP() WHERE customer_id=@id",new{id})==1;
    }
}
