/**
 * ReservationService unit tests.
 * Maps to Feature 2 UI spec (VAR-6): covers all five public HTTP methods.
 * Uses HttpClientTestingModule / HttpTestingController — no real network calls.
 */
import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import {
  ReservationService,
  CreateReservationRequest,
} from './reservation.service';
import { environment } from '../../environments/environment';
import { Part } from '../models/part.model';
import { PartReservation } from '../models/reservation.model';
import { Job } from '../models/job.model';

describe('ReservationService', () => {
  let service: ReservationService;
  let httpMock: HttpTestingController;
  const base = environment.apiBaseUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(ReservationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // ── Happy path: getParts ──────────────────────────────────────────────────

  it('getParts — GET /api/parts returns Part[]', () => {
    const mockParts: Part[] = [
      { partId: 'FILTER-OIL-001', name: 'Oil Filter', stockQuantity: 15 },
      { partId: 'BELT-DRIVE-002', name: 'Drive Belt', stockQuantity: 8 },
    ];

    let result: Part[] | undefined;
    service.getParts().subscribe((parts) => (result = parts));

    const req = httpMock.expectOne(`${base}/parts`);
    expect(req.request.method).toBe('GET');
    req.flush(mockParts);

    expect(result).toEqual(mockParts);
  });

  // ── Happy path: getJobs ───────────────────────────────────────────────────

  it('getJobs — GET /api/jobs returns Job[]', () => {
    const mockJobs: Job[] = [
      {
        id: 1,
        technicianId: 1,
        customerName: 'Acme Corp',
        startTime: '2026-07-10T09:00:00',
        endTime: '2026-07-10T11:00:00',
        status: 'SCHEDULED',
      },
    ];

    let result: Job[] | undefined;
    service.getJobs().subscribe((jobs) => (result = jobs));

    const req = httpMock.expectOne(`${base}/jobs`);
    expect(req.request.method).toBe('GET');
    req.flush(mockJobs);

    expect(result).toEqual(mockJobs);
  });

  // ── Happy path: getReservationsForJob ─────────────────────────────────────

  it('getReservationsForJob — GET /api/reservations?jobId=1 returns PartReservation[]', () => {
    const mockReservations: PartReservation[] = [
      {
        reservationId: 1,
        jobId: 1,
        partId: 'FILTER-OIL-001',
        quantity: 2,
        requestId: 'req-001',
        status: 'ACTIVE',
      },
    ];

    let result: PartReservation[] | undefined;
    service.getReservationsForJob(1).subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${base}/reservations?jobId=1`);
    expect(req.request.method).toBe('GET');
    req.flush(mockReservations);

    expect(result).toEqual(mockReservations);
  });

  // ── Happy path: createReservation ────────────────────────────────────────

  it('createReservation — POST /api/reservations with correct body returns PartReservation', () => {
    const request: CreateReservationRequest = {
      jobId: 1,
      partId: 'FILTER-OIL-001',
      quantity: 2,
      requestId: 'req-001',
    };
    const mockReservation: PartReservation = {
      reservationId: 1,
      jobId: 1,
      partId: 'FILTER-OIL-001',
      quantity: 2,
      requestId: 'req-001',
      status: 'ACTIVE',
    };

    let result: PartReservation | undefined;
    service.createReservation(request).subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${base}/reservations`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(mockReservation, { status: 201, statusText: 'Created' });

    expect(result).toEqual(mockReservation);
    expect(result!.status).toBe('ACTIVE');
  });

  // ── Happy path: releaseReservation ───────────────────────────────────────

  it('releaseReservation — DELETE /api/reservations/1 returns PartReservation with status RELEASED', () => {
    const mockReleased: PartReservation = {
      reservationId: 1,
      jobId: 1,
      partId: 'FILTER-OIL-001',
      quantity: 2,
      requestId: 'req-001',
      status: 'RELEASED',
    };

    let result: PartReservation | undefined;
    service.releaseReservation(1).subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${base}/reservations/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(mockReleased);

    expect(result).toEqual(mockReleased);
    expect(result!.status).toBe('RELEASED');
  });
});
