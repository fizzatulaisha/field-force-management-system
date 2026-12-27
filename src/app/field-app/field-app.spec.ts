import { ApiService } from '../../services/api.service';
import { of } from 'rxjs';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FieldApp } from './field-app';

describe('FieldApp', () => {
  let component: FieldApp;
  let fixture: ComponentFixture<FieldApp>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldApp],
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

    fixture = TestBed.createComponent(FieldApp);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
