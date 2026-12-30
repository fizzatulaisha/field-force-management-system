import { ApiService } from '../services/api.service';
import { of } from 'rxjs';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Jobs } from './jobs';

describe('Jobs', () => {
  let component: Jobs;
  let fixture: ComponentFixture<Jobs>;
  let createJobSpy: ReturnType<typeof vi.fn>;
  let assignJobSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    createJobSpy = vi.fn(() => of({ id: 99 }));
    assignJobSpy = vi.fn(() => of({}));

    await TestBed.configureTestingModule({
      imports: [Jobs],
      providers: [
        {
          provide: ApiService,
          useValue: {
            getJobs: () => of([]),
            getPlannerJobs: () => of([]),
            getSites: () => of([]),
            getCustomers: () => of([]),
            getUsers: () => of([]),
            getDashboardStats: () => of({}),
            getLatestLocation: () => of(null),
            getJobHistory: () => of([]),
            createJob: createJobSpy,
            assignJob: assignJobSpy
          }
        }
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Jobs);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('calls createJob on saveJob and closes modal', () => {
    component.openCreateModal();
    component.newJob.title = 'Inspect Meter';
    component.saveJob();
    expect(createJobSpy).toHaveBeenCalledTimes(1);
    expect(component.showJobModal).toBe(false);
  });

  it('updates state and closes modal on confirmAssignment', () => {
    component.jobs = [{
      id: 'JOB-6',
      rawId: 6,
      title: 'Retest',
      customer: 'Acme',
      site: 'Site A',
      staff: 'Unassigned',
      isoDate: '2026-12-29',
      time: '09:00-11:00',
      priority: 'Normal',
      status: 'Created'
    }];
    component.staffOptions = [{ id: '12', name: 'Maya Reed' }];
    component.openAssignModal(component.jobs[0]);
    component.confirmAssignment('Maya Reed');
    expect(assignJobSpy).toHaveBeenCalledWith(6, '12', expect.any(Number));
    expect(component.showAssignModal).toBe(false);
    expect(component.actionMessage).toContain('Maya Reed');
  });
});