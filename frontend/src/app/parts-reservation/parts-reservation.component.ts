import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Job } from '../models/job.model';
import { Part } from '../models/part.model';
import { PartReservation } from '../models/reservation.model';
import { ReservationService, CreateReservationRequest } from '../services/reservation.service';

@Component({
  selector: 'app-parts-reservation',
  templateUrl: './parts-reservation.component.html',
  styleUrls: ['./parts-reservation.component.css']
})
export class PartsReservationComponent implements OnInit, OnDestroy {

  jobs: Job[] = [];
  selectedJobId: number | null = null;

  parts: Part[] = [];
  selectedPartId: string | null = null;

  quantity: number | null = null;

  reservations: PartReservation[] = [];
  isLoadingReservations = false;
  reservationErrorMessage = '';

  isLoading = false;
  errorMessage = '';
  successMessage = '';

  private currentRequestId = '';
  private readonly destroy$ = new Subject<void>();

  constructor(private reservationService: ReservationService) {}

  ngOnInit(): void {
    this.loadJobs();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadJobs(): void {
    this.isLoading = true;
    this.reservationService.getJobs()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (jobs) => {
          this.jobs = jobs;
          this.isLoading = false;
        },
        error: () => {
          this.isLoading = false;
        }
      });
  }

  onJobSelected(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.reservationErrorMessage = '';
    this.selectedPartId = null;
    this.quantity = null;
    this.currentRequestId = '';
    this.reservations = [];
    if (this.selectedJobId !== null) {
      this.loadParts();
      this.loadReservations();
    }
  }

  loadParts(): void {
    this.isLoading = true;
    this.reservationService.getParts()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (parts) => {
          this.parts = parts;
          this.isLoading = false;
        },
        error: () => {
          this.isLoading = false;
        }
      });
  }

  loadReservations(): void {
    if (this.selectedJobId === null) {
      return;
    }

    const jobId = this.selectedJobId;
    this.isLoadingReservations = true;
    this.reservationErrorMessage = '';
    this.reservationService.getReservationsForJob(jobId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (reservations) => {
          if (this.selectedJobId !== jobId) {
            return;
          }
          this.reservations = reservations.filter((reservation) => reservation.jobId === jobId);
          this.isLoadingReservations = false;
        },
        error: (err) => {
          if (this.selectedJobId !== jobId) {
            return;
          }
          this.reservationErrorMessage = this.getReservationListErrorMessage(err);
          this.isLoadingReservations = false;
        }
      });
  }

  getReservationListErrorMessage(err: any): string {
    if (err?.status === 0 || (typeof err?.status === 'number' && err.status >= 500)) {
      return 'An unexpected error occurred — please try again.';
    }

    if (err?.status === 404) {
      return 'Job or part not found — please refresh and try again.';
    }

    return err?.error?.message ?? 'An unexpected error occurred — please try again.';
  }

  onFormEdit(): void {
    if (!this.currentRequestId) {
      this.currentRequestId = crypto.randomUUID();
    }
  }

  submitReservation(): void {
    if (this.selectedJobId === null || !this.selectedPartId || this.quantity === null || !this.isQuantityValid()) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const req: CreateReservationRequest = {
      jobId: this.selectedJobId,
      partId: this.selectedPartId,
      quantity: this.quantity,
      requestId: this.currentRequestId
    };

    this.reservationService.createReservation(req)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (reservation) => {
          this.successMessage = `Reservation #${reservation.reservationId} created with status ${reservation.status}.`;
          this.currentRequestId = '';
          this.selectedPartId = null;
          this.quantity = null;
          this.isLoading = false;

          if (reservation.jobId === this.selectedJobId) {
            const index = this.reservations.findIndex((item) => item.reservationId === reservation.reservationId);
            if (index >= 0) {
              this.reservations[index] = reservation;
            } else {
              this.reservations = [reservation, ...this.reservations];
            }
          }

          this.loadParts();
          this.loadReservations();
        },
        error: (err) => {
          this.errorMessage = this.getCreateErrorMessage(err);
          this.isLoading = false;
        }
      });
  }

  isQuantityValid(): boolean {
    return this.quantity !== null
      && Number.isInteger(this.quantity)
      && this.quantity >= 1;
  }

  getCreateErrorMessage(err: any): string {
    if (err?.status === 404) {
      return 'Job or part not found — please refresh and try again.';
    }

    if (err?.status === 400 || err?.status === 409) {
      return err?.error?.message ?? 'An unexpected error occurred — please try again.';
    }

    return 'An unexpected error occurred — please try again.';
  }

  releaseReservation(reservationId: number): void {
    if (!window.confirm('Are you sure you want to release this reservation?')) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.reservationService.releaseReservation(reservationId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.loadParts();
          this.loadReservations();
        },
        error: (err) => {
          this.errorMessage = this.getReleaseErrorMessage(err);
          this.isLoading = false;
        }
      });
  }

  getReleaseErrorMessage(err: any): string {
    if (err?.status === 404) {
      return 'Job or part not found — please refresh and try again.';
    }

    if (err?.status === 409) {
      return err?.error?.message ?? 'An unexpected error occurred — please try again.';
    }

    return 'An unexpected error occurred — please try again.';
  }

  isActive(r: PartReservation): boolean {
    return r.status === 'ACTIVE';
  }
}
