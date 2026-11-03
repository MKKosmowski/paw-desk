import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { Dashboard } from './dashboard';
import { User } from '../../services/user';
import { Entry } from '../../services/entry';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let entryServiceMock: {
    getEntries: ReturnType<typeof vi.fn>;
    addEntry: ReturnType<typeof vi.fn>;
    addMessage: ReturnType<typeof vi.fn>;
  };
  const currentUser = signal({
    id: '1',
    firstname: 'Ada',
    lastname: 'Admin',
    login: 'admin',
    role: 'admin' as const,
  });

  beforeEach(async () => {
    entryServiceMock = {
      getEntries: vi.fn((onSuccess: (entries: never[]) => void) => onSuccess([])),
      addEntry: vi.fn(),
      addMessage: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        { provide: User, useValue: { currentUser } },
        {
          provide: Entry,
          useValue: entryServiceMock,
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the administrator account label for an admin', () => {
    expect(fixture.nativeElement.textContent).toContain('Konto administratorskie');
  });

  it('shows only own entries by default and switches to all entries', () => {
    component.entries.set([
      {
        _id: 'own-entry',
        userId: '1',
        title: 'Moje zgłoszenie',
        description: 'Opis',
        category: 'other',
        status: 'open',
        createdAt: '',
      },
      {
        _id: 'other-entry',
        userId: '2',
        title: 'Inne zgłoszenie',
        description: 'Opis',
        category: 'other',
        status: 'open',
        createdAt: '',
      },
    ]);
    fixture.detectChanges();

    const scopeButtons = fixture.nativeElement.querySelectorAll('.entry-scope-button');
    expect(scopeButtons).toHaveLength(2);
    expect(scopeButtons[0].classList).toContain('is-active');
    expect(fixture.nativeElement.querySelectorAll('app-entry-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Twoje zgłoszenia');

    component.setEntryScope('all');
    fixture.detectChanges();

    expect(scopeButtons[1].classList).toContain('is-active');
    expect(fixture.nativeElement.querySelectorAll('app-entry-card')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Zgłoszenia');
  });

  it('allows an admin to manage another user’s entry', () => {
    expect(component.canManageEntry({
      _id: 'entry-id',
      userId: 'another-user',
      title: 'Wpis',
      description: 'Opis',
      category: 'other',
      status: 'open',
      createdAt: '',
    })).toBe(true);
  });

  it('shows add-entry validation inside the modal without calling the service', () => {
    component.openAddEntryModal();
    fixture.detectChanges();
    component.addEntry({ title: '', description: '', category: '', status: 'open' });
    fixture.detectChanges();

    expect(entryServiceMock.addEntry).not.toHaveBeenCalled();
    expect(component.formErrors()).toEqual({
      title: 'Tytuł zgłoszenia jest wymagany.',
      description: 'Opis problemu jest wymagany.',
      category: 'Kategoria zgłoszenia jest wymagana.',
    });
    expect(fixture.nativeElement.textContent).toContain('Tytuł zgłoszenia jest wymagany.');
  });

  it('does not submit an entry without a category', () => {
    component.addEntry({ title: 'Problem', description: 'Opis problemu', category: '', status: 'open' });

    expect(entryServiceMock.addEntry).not.toHaveBeenCalled();
    expect(component.formErrors().category).toBe('Kategoria zgłoszenia jest wymagana.');
  });

  it('rejects invisible whitespace in entry fields', () => {
    component.addEntry({
      title: '\u200B\uFEFF',
      description: '\u200B',
      category: 'technical',
      status: 'open',
    });

    expect(entryServiceMock.addEntry).not.toHaveBeenCalled();
    expect(component.formErrors().title).toBe('Tytuł zgłoszenia jest wymagany.');
    expect(component.formErrors().description).toBe('Opis problemu jest wymagany.');
  });

  it('shows add-message validation inside the modal without calling the service', () => {
    component.selectedEntryId.set('entry-id');
    component.openMessageModal();
    fixture.detectChanges();
    component.addMessage('', false);
    fixture.detectChanges();

    expect(entryServiceMock.addMessage).not.toHaveBeenCalled();
    expect(component.formErrors().message).toBe('Treść wiadomości jest wymagana.');
    expect(fixture.nativeElement.textContent).toContain('Treść wiadomości jest wymagana.');
  });

  it('rejects invisible whitespace in messages', () => {
    component.selectedEntryId.set('entry-id');
    component.addMessage('\u200B\uFEFF', false);

    expect(entryServiceMock.addMessage).not.toHaveBeenCalled();
    expect(component.formErrors().message).toBe('Treść wiadomości jest wymagana.');
  });
});
