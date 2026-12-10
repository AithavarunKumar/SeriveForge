import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Part } from '../models/part.model';
import { PartReservation } from '../models/reservation.model';
import { Job } from '../models/job.model';

export interface CreateReservationRequest {
  jobId: number;
  partId: string;
  quantity: number;
  requestId: string;
}

@Injectable({ providedIn: 'root' })
export class ReservationService {

  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  getParts(): Observable<Part[]> {
    return this.http.get<Part[]>(`${this.baseUrl}/parts`);
  }

  getJobs(): Observable<Job[]> {
    return this.http.get<Job[]>(`${this.baseUrl}/jobs`);
  }

  getReservationsForJob(jobId: number): Observable<PartReservation[]> {
    return this.http.get<PartReservation[]>(`${this.baseUrl}/reservations?jobId=${jobId}`);
  }

  createReservation(req: CreateReservationRequest): Observable<PartReservation> {
    return this.http.post<PartReservation>(`${this.baseUrl}/reservations`, req);
  }

  releaseReservation(id: number): Observable<PartReservation> {
    return this.http.delete<PartReservation>(`${this.baseUrl}/reservations/${id}`);
  }
}
