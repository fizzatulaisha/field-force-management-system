import { ApiService } from '../../services/api.service';
import { of } from 'rxjs';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Jobs } from './jobs';

describe('Jobs', () => {
  let component: Jobs;
  let fixture: ComponentFixture<Jobs>;

  beforeEach(async () => {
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
            getJobHistory: () => of([])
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
});
