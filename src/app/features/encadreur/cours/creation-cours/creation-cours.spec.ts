import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreationCours } from './creation-cours';

describe('CreationCours', () => {
  let component: CreationCours;
  let fixture: ComponentFixture<CreationCours>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreationCours],
    }).compileComponents();

    fixture = TestBed.createComponent(CreationCours);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
