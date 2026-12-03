export interface PartReservation {
  reservationId: number;
  jobId: number;
  partId: string;
  quantity: number;
  requestId: string;
  status: 'ACTIVE' | 'RELEASED';
}
