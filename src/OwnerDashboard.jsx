import AddProduct from './AddProduct';
import EditProduct from './EditProduct';
import MyListings from './MyListings';
import BookingRequests from './BookingRequests';

function OwnerDashboard({
  user,
  categories,
  showAddProduct,
  addProductMessage,
  onDismissAddProductMessage,
  onCloseAddProduct,
  onProductAdded,
  editingProduct,
  onCloseEditProduct,
  onProductUpdated,
  listings,
  listingsLoading,
  listingsError,
  onRetryListings,
  onOpenAddProduct,
  onEditProduct,
  onListingUpdated,
  onListingDeleted,
  requests,
  requestsLoading,
  requestsError,
  ownedProductIds,
  onRetryRequests,
  onRequestUpdated,
}) {
  return (
    <div className="owner-dashboard">
      {showAddProduct && (
        <AddProduct
          user={user}
          categories={categories}
          onClose={onCloseAddProduct}
          onProductAdded={onProductAdded}
        />
      )}
      {editingProduct && (
        <EditProduct
          user={user}
          product={editingProduct}
          categories={categories}
          onClose={onCloseEditProduct}
          onProductUpdated={onProductUpdated}
        />
      )}

      <header className="dashboard-page-heading">
        <p className="tagline">OWNER DASHBOARD</p>
        <h1>Manage your rentals</h1>
        <p>List products, manage availability, and respond to booking requests.</p>
      </header>

      {addProductMessage && (
        <div className="add-product-success" role="status">
          <span>{addProductMessage}</span>
          <button
            type="button"
            className="add-product-success-close"
            aria-label="Dismiss success message"
            onClick={onDismissAddProductMessage}
          >
            ×
          </button>
        </div>
      )}

      <MyListings
        user={user}
        listings={listings}
        loading={listingsLoading}
        error={listingsError}
        onRetry={onRetryListings}
        onOpenAddProduct={onOpenAddProduct}
        onEditProduct={onEditProduct}
        onListingUpdated={onListingUpdated}
        onListingDeleted={onListingDeleted}
      />

      <BookingRequests
        user={user}
        requests={requests}
        ownedProductIds={ownedProductIds}
        loading={requestsLoading}
        error={requestsError}
        onRetry={onRetryRequests}
        onRequestUpdated={onRequestUpdated}
      />
    </div>
  );
}

export default OwnerDashboard;
