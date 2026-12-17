import { useAdmin } from '@/context/AdminContext';

export function AdminCustomersPage() {
  const { customers } = useAdmin();

  return (
    <>
      <p className="type-body-sm text-secondary">
        Sample customer records for development preview only. No real customer data is stored here.
      </p>

      <div className="v2-admin-table-wrap">
        <table className="v2-admin-table">
          <thead>
            <tr>
              <th>Customer Name</th>
              <th>Mobile Number</th>
              <th>Orders</th>
              <th>Registered Date</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td>
                  <strong>{customer.name}</strong>
                </td>
                <td className="text-secondary">{customer.mobilePlaceholder}</td>
                <td>{customer.orderCount}</td>
                <td className="text-muted">{customer.registeredDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
