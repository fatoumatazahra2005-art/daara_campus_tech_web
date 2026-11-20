import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModuleItem } from './module-item';

describe('ModuleItem', () => {
  let component: ModuleItem;
  let fixture: ComponentFixture<ModuleItem>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModuleItem],
    }).compileComponents();

    fixture = TestBed.createComponent(ModuleItem);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
