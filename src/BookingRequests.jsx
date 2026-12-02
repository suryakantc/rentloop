import { useState } from 'react';
import { supabase } from './supabase';

function BookingRequests({
  user,
  requests,
  ownedProductIds,
  loading,
  error,
  onRetry,
  onRequestUpdated,
}) {
  const [processingRequest, setProcessingRequest] = useState(null);
  const [actionError, setActionError] = useState('');

  const isBusy = processingRequest !== null;

  async function handleUpdateStatus(request, nextStatus) {
    if (!user?.id || isBusy) {
      return;
    }

    if (!request.productId || !ownedProductIds.includes(request.productId)) {
      setActionError(
        'Unable to verify product ownership for this request. Please refresh and try again.'
      );
      return;
    }

    if (nextStatus === 'Rejected') {
      const shouldReject = window.confirm(
        `Are you sure you want to reject the booking request for "${request.productName}" (${request.startDate} to ${request.endDate})?`
      );

      if (!shouldReject) {
        return;
      }
    }

    setActionError('');
    setProcessingRequest({
      id: request.id,
      action: nextStatus === 'Confirmed' ? 'approve' : 'reject',
    });

    try {
      const { data: updatedBooking, error: updateError } = await supabase
        .from('bookings')
        .update({ status: nextStatus })
        .eq('id', request.id)
        .in('product_id', ownedProductIds)
        .eq('status', 'Pending')
        .select()
        .maybeSingle();

      if (updateError) {
        setActionError(
          nextStatus === 'Confirmed' && updateError.code === '23P01'
            ? 'Cannot approve: this product already has a confirmed booking overlapping these dates.'
            : updateError.message ||
                'Could not update this booking request. Please try again.'
        );
        return;
      }

      if (!updatedBooking) {
        setActionError(
          'This booking request could not be updated. Please refresh and try again.'
        );
        return;
      }

      onRequestUpdated?.(updatedBooking);
    } finally {
      setProcessingRequest(null);
    }
  }

  return (
    <section className="booking-requests" id="booking-requests">
      <div className="booking-requests-header">
        <div>
          <h2>Incoming Booking Requests</h2>
          <p className="history-subtitle">
            Review and approve or reject rental requests for your listed items.
          </p>
        </div>
      </div>

      {actionError && (
        <div className="my-listings-error" role="alert">
          <span>{actionError}</span>
          <button
            type="button"
            className="my-listings-error-close"
            aria-label="Dismiss error message"
            onClick={() => setActionError('')}
          >
            ×
          </button>
        </div>
      )}

      {loading ? (
        <p className="no-bookings">Loading incoming booking requests...</p>
      ) : error ? (
        <div className="no-bookings my-listings-fetch-error">
          <p>{error}</p>
          <button type="button" className="rent-btn" onClick={onRetry}>
            Try Again
          </button>
        </div>
      ) : requests.length === 0 ? (
        <p className="no-bookings">
          No booking requests for your products yet.
        </p>
      ) : (
        <div className="requests-list">
          {requests.map((request) => {
            const requestStatus = request.status || 'Pending';
            const isPending = requestStatus.toLowerCase() === 'pending';
            const isApproving =
              processingRequest?.id === request.id &&
              processingRequest?.action === 'approve';
            const isRejecting =
              processingRequest?.id === request.id &&
              processingRequest?.action === 'reject';

            return (
              <div className="history-card request-card" key={request.id}>
                <h3>{request.productName}</h3>

                <p>Start date: {request.startDate}</p>
                <p>Return date: {request.endDate}</p>
                <p>Duration: {request.rentalDays} day(s)</p>

                <div className="history-total">
                  Total rental amount: ₹{request.totalPrice}
                </div>

                <div className="request-footer">
                  <span
                    className={`booking-status ${requestStatus.toLowerCase()}`}
                  >
                    {requestStatus}
                  </span>

                  {isPending && (
                    <div className="request-actions">
                      <button
                        type="button"
                        className="request-action-btn approve-request-btn"
                        disabled={isBusy}
                        onClick={() => handleUpdateStatus(request, 'Confirmed')}
                      >
                        {isApproving ? 'Approving...' : 'Approve'}
                      </button>

                      <button
                        type="button"
                        className="request-action-btn reject-request-btn"
                        disabled={isBusy}
                        onClick={() => handleUpdateStatus(request, 'Rejected')}
                      >
                        {isRejecting ? 'Rejecting...' : 'Reject'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default BookingRequests;
