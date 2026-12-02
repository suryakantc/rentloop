function DashboardSelection({ user, onSelectDashboard }) {
  return (
    <main className="dashboard-selection">
      <p className="tagline">YOUR RENTLOOP ACCOUNT</p>
      <h1>Welcome to RentLoop</h1>
      <p className="dashboard-selection-copy">
        Choose what you would like to do today. You can switch dashboards
        whenever you want.
      </p>

      <div className="dashboard-choice-grid">
        <button
          type="button"
          className="dashboard-choice-card"
          onClick={() => onSelectDashboard('renter')}
        >
          <span className="dashboard-choice-icon" aria-hidden="true">🔎</span>
          <span className="dashboard-choice-title">Rent a Product</span>
          <span className="dashboard-choice-description">
            Browse products, request a rental, and track your bookings.
          </span>
        </button>

        <button
          type="button"
          className="dashboard-choice-card"
          onClick={() => onSelectDashboard('owner')}
        >
          <span className="dashboard-choice-icon" aria-hidden="true">📦</span>
          <span className="dashboard-choice-title">Give for Rent</span>
          <span className="dashboard-choice-description">
            List your products and manage incoming rental requests.
          </span>
        </button>
      </div>

      {user?.email && <p className="dashboard-selection-user">Signed in as {user.email}</p>}
    </main>
  );
}

export default DashboardSelection;
