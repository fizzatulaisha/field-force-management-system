import { ApiService } from '../../services/api.service';
import { of } from 'rxjs';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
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

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
