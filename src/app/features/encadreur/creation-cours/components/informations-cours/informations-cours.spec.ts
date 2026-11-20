import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InformationsCoursComponent } from './informations-cours';

describe('InformationsCours', () => {
  let component: InformationsCoursComponent;
  let fixture: ComponentFixture<InformationsCoursComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InformationsCoursComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InformationsCoursComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
