import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { EntryFormModalComponent } from './entry-form-modal';
import { Category } from '../../services/category';

describe('EntryFormModalComponent', () => {
  let fixture: ComponentFixture<EntryFormModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EntryFormModalComponent],
      providers: [{
        provide: Category,
        useValue: {
          getAvailableCategories: vi.fn((onSuccess: (categories: { _id: string; name: string; normalizedName: string }[]) => void) => {
            onSuccess([
              {_id: '1', name: 'Sprzęt', normalizedName: 'sprzęt'},
              {_id: '2', name: 'Konto', normalizedName: 'konto'},
            ]);
          }),
        },
      }],
    }).compileComponents();

    fixture = TestBed.createComponent(EntryFormModalComponent);
    fixture.detectChanges();
  });

  it('renders categories returned by the database', () => {
    const options = fixture.nativeElement.querySelectorAll('#category option');

    expect(options).toHaveLength(3);
    expect(options[1].value).toBe('sprzęt');
    expect(options[1].textContent).toContain('Sprzęt');
    expect(options[2].value).toBe('konto');
  });
});
