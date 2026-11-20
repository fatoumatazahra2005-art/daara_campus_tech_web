import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ValidationCours } from './validation-cours';

describe('ValidationCours', () => {
  let component: ValidationCours;
  let fixture: ComponentFixture<ValidationCours>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ValidationCours],
    }).compileComponents();

    fixture = TestBed.createComponent(ValidationCours);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
