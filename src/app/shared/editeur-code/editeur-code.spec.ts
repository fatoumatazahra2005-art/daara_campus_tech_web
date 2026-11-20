import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditeurCode } from './editeur-code';

describe('EditeurCode', () => {
  let component: EditeurCode;
  let fixture: ComponentFixture<EditeurCode>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditeurCode],
    }).compileComponents();

    fixture = TestBed.createComponent(EditeurCode);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
