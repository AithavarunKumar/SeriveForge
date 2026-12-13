/**
 * PartsReservationComponent unit tests.
 * Maps to Feature 2 UI spec (VAR-6) — every named test covers exactly one AC item
 * from the Definition of Done. Tests assert spec requirements, not just happy paths.
 */
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of, throwError, Subject } from 'rxjs';

import { PartsReservationComponent } from './parts-reservation.component';
import { ReservationService } from '../services/reservation.service';
import { Part } from '../models/part.model';
import { PartReservation } from '../models/reservation.model';
import { Job } from '../models/job.model';

// ── Shared fixtures ──────────────────────────────────────────────────────────

const MOCK_JOBS: Job[] = [
  {
    id: 1,
    technicianId: 1,
    customerName: 'Acme Corp',
    startTime: '2026-07-10T09:00:00',
    endTime: '2026-07-10T11:00:00',
    status: 'SCHEDULED',
  },
];

const MOCK_PARTS: Part[] = [
  { partId: 'FILTER-OIL-001', name: 'Oil Filter', stockQuantity: 15 },
  { partId: 'BELT-DRIVE-002', name: 'Drive Belt', stockQuantity: 8 },
];

const MOCK_RESERVATION_ACTIVE: PartReservation = {
  reservationId: 1,
  jobId: 1,
  partId: 'FILTER-OIL-001',
  quantity: 2,
  requestId: 'req-001',
  status: 'ACTIVE',
};

const MOCK_RESERVATION_RELEASED: PartReservation = {
  reservationId: 2,
  jobId: 1,
  partId: 'BELT-DRIVE-002',
  quantity: 1,
  requestId: 'req-002',
  status: 'RELEASED',
};

// ── Helper: find a button by its trimmed text content ────────────────────────

function findButton(root: HTMLElement, label: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => b.textContent?.trim() === label
  );
}

// ── Test suite ───────────────────────────────────────────────────────────────

describe('PartsReservationComponent', () => {
  let component: PartsReservationComponent;
  let fixture: ComponentFixture<PartsReservationComponent>;
  let svc: jasmine.SpyObj<ReservationService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj<ReservationService>('ReservationService', [
      'getJobs',
      'getParts',
      'getReservationsForJob',
      'createReservation',
      'releaseReservation',
    ]);

    // Defaults — individual tests override where needed
    svc.getJobs.and.returnValue(of(MOCK_JOBS));
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));
    svc.createReservation.and.returnValue(
      of({ ...MOCK_RESERVATION_ACTIVE, reservationId: 99 })
    );
    svc.releaseReservation.and.returnValue(
      of({ ...MOCK_RESERVATION_ACTIVE, status: 'RELEASED' } as PartReservation)
    );

    await TestBed.configureTestingModule({
      declarations: [PartsReservationComponent],
      imports: [FormsModule],
      providers: [{ provide: ReservationService, useValue: svc }],
    }).compileComponents();

    fixture = TestBed.createComponent(PartsReservationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges(); // triggers ngOnInit → loadJobs()
  });

  afterEach(() => {
    fixture.destroy();
  });

  // ── AC-UI-1 ─────────────────────────────────────────────────────────────

  it('AC-UI-1 — parts list displays after job selection', fakeAsync(() => {
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    fixture.detectChanges();

    expect(svc.getParts).toHaveBeenCalled();

    // The parts table must render at least one data row
    const ne = fixture.nativeElement as HTMLElement;
    const partRows = ne.querySelectorAll<HTMLTableRowElement>('table tbody tr');
    expect(partRows.length).toBeGreaterThan(0);
  }));

  it('AC-UI-1 — empty state shown when no parts', fakeAsync(() => {
    svc.getParts.and.returnValue(of([]));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    fixture.detectChanges();

    const pageText: string = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(pageText).toContain('No parts available');
  }));

  it('AC-UI-1 — quantity validation — invalid quantity blocked', fakeAsync(() => {
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    fixture.detectChanges();

    // Provide a part selection but an invalid quantity (0)
    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 0;
    fixture.detectChanges();

    const ne = fixture.nativeElement as HTMLElement;
    const btn = findButton(ne, 'Reserve Part');
    expect(btn).toBeTruthy('Reserve Part button must exist in DOM');
    expect(btn!.disabled).toBeTrue();
  }));

  // ── AC-UI-2 ─────────────────────────────────────────────────────────────

  it('AC-UI-2 — successful reservation', fakeAsync(() => {
    const created: PartReservation = {
      reservationId: 42,
      jobId: 1,
      partId: 'FILTER-OIL-001',
      quantity: 1,
      requestId: 'req-new',
      status: 'ACTIVE',
    };
    svc.createReservation.and.returnValue(of(created));
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();

    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1;
    component.onFormEdit();

    component.submitReservation();
    tick();
    fixture.detectChanges();

    expect(svc.createReservation).toHaveBeenCalledWith(
      jasmine.objectContaining({
        jobId: 1,
        partId: 'FILTER-OIL-001',
        quantity: 1,
      })
    );
    // Success message must mention the returned reservationId
    expect(component.successMessage).toContain('42');
    // Form values must be reset after success
    expect(component.selectedPartId).toBeNull();
    expect(component.quantity).toBeNull();
  }));

  it('AC-UI-2 — requestId reused on retry', fakeAsync(() => {
    // First call fails (requestId must NOT be reset on error)
    svc.createReservation.and.returnValue(
      throwError(() => ({ error: { message: 'Server error' }, status: 500 }))
    );
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();

    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 2;
    component.onFormEdit(); // generates requestId

    component.submitReservation(); // attempt 1 — fails
    tick();

    // Second attempt — succeeds
    svc.createReservation.and.returnValue(
      of({ ...MOCK_RESERVATION_ACTIVE, reservationId: 10 })
    );

    // Do NOT call onFormEdit() again — requestId must be reused
    component.submitReservation(); // attempt 2
    tick();

    const calls = svc.createReservation.calls.allArgs();
    expect(calls.length).toBe(2);
    expect(calls[0][0].requestId).not.toBe('');
    // Both attempts must carry the same requestId
    expect(calls[0][0].requestId).toBe(calls[1][0].requestId);
  }));

  it('AC-UI-2 — requestId reset after success', fakeAsync(() => {
    svc.createReservation.and.returnValue(
      of({ ...MOCK_RESERVATION_ACTIVE, reservationId: 10 })
    );
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();

    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1;
    component.onFormEdit(); // generates first requestId

    const idBefore = (component as any).currentRequestId as string;
    expect(idBefore).not.toBe('');

    component.submitReservation(); // succeeds — resets currentRequestId to ''
    tick();

    // After success the internal requestId must be empty
    expect((component as any).currentRequestId).toBe('');

    // Editing the form again must produce a fresh, different UUID
    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1;
    component.onFormEdit();

    const idAfter = (component as any).currentRequestId as string;
    expect(idAfter).not.toBe('');
    expect(idAfter).not.toBe(idBefore);
  }));

  it('AC-UI-2 — in-flight duplicate prevention', fakeAsync(() => {
    const subject = new Subject<PartReservation>();
    svc.createReservation.and.returnValue(subject.asObservable());
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();

    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1;
    component.onFormEdit();

    component.submitReservation(); // HTTP request is now in-flight (Subject not emitted)
    // No tick() — subject has not emitted yet

    expect(component.isLoading).toBeTrue();
    fixture.detectChanges();

    const ne = fixture.nativeElement as HTMLElement;
    const btn = findButton(ne, 'Reserve Part');
    expect(btn).toBeTruthy('Reserve Part button must exist in DOM');
    expect(btn!.disabled).toBeTrue();

    // Clean up: resolve the subject so the subscription terminates cleanly
    subject.next({ ...MOCK_RESERVATION_ACTIVE, reservationId: 20 });
    subject.complete();
    tick();
  }));

  // ── AC-UI-3 ─────────────────────────────────────────────────────────────

  it('AC-UI-3 — reservations list renders', fakeAsync(() => {
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([MOCK_RESERVATION_ACTIVE]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    fixture.detectChanges();

    const ne = fixture.nativeElement as HTMLElement;

    // Find the reservations table by its header text
    const allTables = Array.from(ne.querySelectorAll<HTMLTableElement>('table'));
    const reservationsTable = allTables.find((t) =>
      t.textContent?.includes('Reservation ID')
    );
    expect(reservationsTable).toBeTruthy('Reservations table must be present in DOM');

    const rows = reservationsTable!.querySelectorAll<HTMLTableRowElement>('tbody tr');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('1'); // reservationId
  }));

  it('AC-UI-3 — release button only for ACTIVE', fakeAsync(() => {
    const mixed: PartReservation[] = [MOCK_RESERVATION_ACTIVE, MOCK_RESERVATION_RELEASED];
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of(mixed));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    fixture.detectChanges();

    const ne = fixture.nativeElement as HTMLElement;
    const releaseBtns = Array.from(
      ne.querySelectorAll<HTMLButtonElement>('button')
    ).filter((b) => b.textContent?.trim() === 'Release');

    // Only the ACTIVE reservation gets a Release button; RELEASED must not
    expect(releaseBtns.length).toBe(1);
  }));

  it('AC-UI-3 — release requires confirmation', fakeAsync(() => {
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([MOCK_RESERVATION_ACTIVE]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();

    spyOn(window, 'confirm').and.returnValue(false); // user cancels

    component.releaseReservation(1);
    tick();

    expect(window.confirm).toHaveBeenCalled();
    expect(svc.releaseReservation).not.toHaveBeenCalled();
  }));

  // ── AC-UI-4 ─────────────────────────────────────────────────────────────

  it('AC-UI-4 — 409 error message shown', fakeAsync(() => {
    const apiMessage =
      'Insufficient stock for Oil Filter: requested 10 but only 5 available';
    svc.createReservation.and.returnValue(
      throwError(() => ({ status: 409, error: { message: apiMessage } }))
    );
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 10;
    component.onFormEdit();

    component.submitReservation();
    tick();
    fixture.detectChanges();

    // ApiError.message from backend must be surfaced verbatim (AC-UI-4)
    expect(component.errorMessage).toBe(apiMessage);

    // Error must appear in DOM, not only in the browser console (AC-UI-4)
    const pageText: string = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(pageText).toContain(apiMessage);
  }));

  it('AC-UI-4 — 404 error message shown', fakeAsync(() => {
    svc.createReservation.and.returnValue(
      throwError(() => ({
        status: 404,
        error: { message: 'No job with id 999' }, // backend's actual message
      }))
    );
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1;
    component.onFormEdit();

    component.submitReservation();
    tick();
    fixture.detectChanges();

    // Spec-required fixed text for any 404 (AC-UI-4)
    expect(component.errorMessage).toBe(
      'Job or part not found — please refresh and try again.'
    );
  }));

  it('AC-UI-4 — form values preserved on error', fakeAsync(() => {
    svc.createReservation.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { message: 'Active reservation already exists for job 1' },
      }))
    );
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 3;
    component.onFormEdit();

    component.submitReservation();
    tick();

    // On any error, the user's entered values must be preserved (AC-UI-4)
    expect(component.selectedPartId).toBe('FILTER-OIL-001');
    expect(component.quantity).toBe(3);
  }));

  it('AC-UI-4 — 400 error message shown', fakeAsync(() => {
    const apiMessage = 'requestId must not be blank';
    svc.createReservation.and.returnValue(
      throwError(() => ({ status: 400, error: { message: apiMessage } }))
    );
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1;
    component.onFormEdit();

    component.submitReservation();
    tick();
    fixture.detectChanges();

    expect(component.errorMessage).toBe(apiMessage);
    const pageText: string = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(pageText).toContain(apiMessage);
  }));

  it('AC-UI-4 — 409 on release shown', fakeAsync(() => {
    const apiMessage = 'Reservation 1 is already RELEASED';
    svc.releaseReservation.and.returnValue(
      throwError(() => ({ status: 409, error: { message: apiMessage } }))
    );
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([MOCK_RESERVATION_ACTIVE]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();

    spyOn(window, 'confirm').and.returnValue(true);
    component.releaseReservation(1);
    tick();
    fixture.detectChanges();

    expect(component.errorMessage).toBe(apiMessage);
  }));

  it('AC-UI-4 — 5xx error shows generic message', fakeAsync(() => {
    svc.createReservation.and.returnValue(
      throwError(() => ({ status: 500, error: null }))
    );
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1;
    component.onFormEdit();

    component.submitReservation();
    tick();
    fixture.detectChanges();

    expect(component.errorMessage).toBe(
      'An unexpected error occurred — please try again.'
    );
  }));

  // ── AC-UI-5 ─────────────────────────────────────────────────────────────

  it('AC-UI-5 — aria-live region present in DOM', () => {
    const ne = fixture.nativeElement as HTMLElement;
    const liveRegion = ne.querySelector('[aria-live="polite"]');
    expect(liveRegion).toBeTruthy('An aria-live="polite" region must exist');
  });

  it('AC-UI-5 — form controls have accessible labels', fakeAsync(() => {
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    fixture.detectChanges();

    const ne = fixture.nativeElement as HTMLElement;

    // Job select must have an associated label
    const jobSelect = ne.querySelector<HTMLSelectElement>('#jobSelect');
    expect(jobSelect).toBeTruthy('Job select must exist');
    const jobLabel = ne.querySelector<HTMLLabelElement>('label[for="jobSelect"]');
    expect(jobLabel).toBeTruthy('Job select must have a <label for="jobSelect">');

    // Part select must have an associated label
    const partSelect = ne.querySelector<HTMLSelectElement>('#partSelect');
    expect(partSelect).toBeTruthy('Part select must exist');
    const partLabel = ne.querySelector<HTMLLabelElement>('label[for="partSelect"]');
    expect(partLabel).toBeTruthy('Part select must have a <label for="partSelect">');

    // Quantity input must have an associated label
    const qtyInput = ne.querySelector<HTMLInputElement>('#quantityInput');
    expect(qtyInput).toBeTruthy('Quantity input must exist');
    const qtyLabel = ne.querySelector<HTMLLabelElement>('label[for="quantityInput"]');
    expect(qtyLabel).toBeTruthy('Quantity input must have a <label for="quantityInput">');
  }));

  it('VAR-7 — filters retrieved reservations to the selected job', fakeAsync(() => {
    const otherJob: PartReservation = {
      ...MOCK_RESERVATION_ACTIVE,
      reservationId: 77,
      jobId: 2,
    };
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(of([MOCK_RESERVATION_ACTIVE, otherJob]));

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();

    expect(component.reservations).toEqual([MOCK_RESERVATION_ACTIVE]);
  }));

  it('VAR-7 — retrieval failure is not shown as an empty list', fakeAsync(() => {
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(
      throwError(() => ({ status: 500, error: { message: 'Reservation retrieval failed' } }))
    );

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    fixture.detectChanges();

    expect(component.reservations).toEqual([]);
    expect(component.reservationErrorMessage).toBe(
      'An unexpected error occurred — please try again.'
    );
    expect(fixture.nativeElement.textContent).not.toContain('No reservations for this job');
  }));

  it('VAR-8 — fractional quantity is blocked and explained', fakeAsync(() => {
    component.selectedJobId = 1;
    component.onJobSelected();
    tick();

    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1.5;
    fixture.detectChanges();

    const ne = fixture.nativeElement as HTMLElement;
    const btn = findButton(ne, 'Reserve Part');
    expect(btn!.disabled).toBeTrue();
    expect(ne.textContent).toContain('Quantity must be a positive integer');

    component.submitReservation();
    expect(svc.createReservation).not.toHaveBeenCalled();
  }));

  it('VAR-8 — 5xx with a server message stays a generic unexpected-error message', fakeAsync(() => {
    svc.createReservation.and.returnValue(
      throwError(() => ({ status: 500, error: { message: 'Internal Server Error' } }))
    );

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1;
    component.onFormEdit();

    component.submitReservation();
    tick();

    expect(component.errorMessage).toBe(
      'An unexpected error occurred — please try again.'
    );
  }));

  it('VAR-8 — network status 0 shows generic unexpected-error message', fakeAsync(() => {
    svc.createReservation.and.returnValue(
      throwError(() => ({ status: 0, error: { message: 'Http failure response' } }))
    );

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    component.selectedPartId = 'FILTER-OIL-001';
    component.quantity = 1;
    component.onFormEdit();

    component.submitReservation();
    tick();

    expect(component.errorMessage).toBe(
      'An unexpected error occurred — please try again.'
    );
  }));

  it('VAR-8 — reservation retrieval status 0 shows generic unexpected-error message', fakeAsync(() => {
    svc.getParts.and.returnValue(of(MOCK_PARTS));
    svc.getReservationsForJob.and.returnValue(
      throwError(() => ({ status: 0, error: { message: 'Http failure response' } }))
    );

    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    fixture.detectChanges();

    expect(component.reservationErrorMessage).toBe(
      'An unexpected error occurred — please try again.'
    );
  }));

  it('VAR-8 — quantity and reservation feedback use aria-live regions', fakeAsync(() => {
    component.selectedJobId = 1;
    component.onJobSelected();
    tick();
    fixture.detectChanges();

    const liveRegions = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('[aria-live="polite"]')
    );

    expect(liveRegions.length).toBeGreaterThanOrEqual(3);
  }));
});
