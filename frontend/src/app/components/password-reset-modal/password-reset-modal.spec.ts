import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { PasswordResetModalComponent } from './password-reset-modal';

describe('PasswordResetModalComponent', () => {
  let component: PasswordResetModalComponent;
  let fixture: ComponentFixture<PasswordResetModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PasswordResetModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PasswordResetModalComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('emits the entered login and new password on submit', () => {
    const save = vi.fn();
    component.save.subscribe(save);
    component.login = 'jan';
    component.password = 'secret1';

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    expect(save).toHaveBeenCalledWith({ login: 'jan', password: 'secret1' });
  });

  it('emits cancel when the cancel button is clicked', () => {
    const cancel = vi.fn();
    component.cancel.subscribe(cancel);

    fixture.nativeElement.querySelector('.btn-light').click();

    expect(cancel).toHaveBeenCalled();
  });
});
