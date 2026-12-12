import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FieldApp } from './field-app';

describe('FieldApp', () => {
  let component: FieldApp;
  let fixture: ComponentFixture<FieldApp>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldApp],
    }).compileComponents();

    fixture = TestBed.createComponent(FieldApp);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
