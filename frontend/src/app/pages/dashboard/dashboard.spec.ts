import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { Dashboard } from './dashboard';
import { User } from '../../services/user';
import { Entry } from '../../services/entry';
import { Category } from '../../services/category';
import { User as UserData } from '../../../models/user';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let entryServiceMock: {
    getEntries: ReturnType<typeof vi.fn>;
    addEntry: ReturnType<typeof vi.fn>;
    addMessage: ReturnType<typeof vi.fn>;
  };
  let getUsersMock: ReturnType<typeof vi.fn>;
  const currentUser = signal<UserData>({
    id: '1',
    firstname: 'Ada',
    lastname: 'Admin',
    login: 'admin',
    role: 'user' as const,
  });

  beforeEach(async () => {
    currentUser.set({
      id: '1',
      firstname: 'Ada',
      lastname: 'Admin',
      login: 'admin',
      role: 'user',
    });
    entryServiceMock = {
      getEntries: vi.fn(),
      addEntry: vi.fn(),
      addMessage: vi.fn(),
    };
    getUsersMock = vi.fn((query, onSuccess) =>
      onSuccess({
        users: [],
        pagination: { page: query.page, limit: query.limit, total: 2, totalPages: 2 },
      }),
    );

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        { provide: User, useValue: { currentUser, getUsers: getUsersMock } },
        {
          provide: Entry,
          useValue: entryServiceMock,
        },
        {
          provide: Category,
          useValue: {
            getCategories: vi.fn((query, onSuccess) =>
              onSuccess({
                categories: [],
                pagination: { page: query.page, limit: query.limit, total: 0, totalPages: 0 },
              }),
            ),
            getAvailableCategories: vi.fn((onSuccess: (categories: never[]) => void) =>
              onSuccess([]),
            ),
            addCategory: vi.fn(),
            updateCategory: vi.fn(),
            deleteCategory: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the administrator account label for an admin', () => {
    currentUser.set({ ...currentUser(), role: 'admin' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Konto administratorskie');
  });

  it('shows administration tiles instead of entries for an admin', () => {
    currentUser.set({ ...currentUser(), role: 'admin' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Panel administratora');
    expect(fixture.nativeElement.textContent).toContain('Wpisy');
    expect(fixture.nativeElement.textContent).toContain('Użytkownicy');
    expect(fixture.nativeElement.textContent).toContain('Kategorie');
    expect(fixture.nativeElement.querySelectorAll('.admin-dashboard-card')).toHaveLength(4);
    expect(fixture.nativeElement.querySelectorAll('.entry-scope-button')).toHaveLength(0);
  });

  it('opens the category management view from the admin tiles', () => {
    currentUser.set({ ...currentUser(), role: 'admin' });
    component.openAdminView('categories');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-category-management')).toBeTruthy();
  });

  it('opens all entries with an admin-only link back to the administration menu', () => {
    currentUser.set({ ...currentUser(), role: 'admin' });
    component.openAdminView('entries');
    fixture.detectChanges();

    expect(component.entryScope()).toBe('all');
    expect(fixture.nativeElement.querySelector('.admin-back-button')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Panel administratora');
  });

  it('returns from admin entries to the administration menu', () => {
    currentUser.set({ ...currentUser(), role: 'admin' });
    component.openAdminView('entries');
    component.showAdminMenu();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.admin-dashboard-card')).toHaveLength(4);
    expect(fixture.nativeElement.querySelector('.admin-back-button')).toBeFalsy();
  });

  it('shows the number of password requests on the users tile', () => {
    currentUser.set({ ...currentUser(), role: 'admin' });
    component.showAdminMenu();
    fixture.detectChanges();

    expect(getUsersMock).toHaveBeenLastCalledWith(
      { page: 1, limit: 1, sort: 'login', order: 'asc', passwordRequest: true },
      expect.any(Function),
      expect.any(Function),
    );
    expect(
      fixture.nativeElement.querySelector('.admin-dashboard-card__badge').textContent,
    ).toContain('Prośby o hasło: 2');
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

  it('reloads entries with selected filters, sorting and page', () => {
    component.setCategory('technical');
    component.setStatus('closed');
    component.setSort('title');
    component.setOrder('asc');
    component.totalPages.set(3);
    component.goToPage(2);

    expect(entryServiceMock.getEntries).toHaveBeenLastCalledWith(
      {
        page: 2,
        limit: 10,
        sort: 'title',
        order: 'asc',
        category: 'technical',
        status: 'closed',
        scope: 'mine',
      },
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('allows an admin to manage another user’s entry', () => {
    currentUser.set({ ...currentUser(), role: 'admin' });

    expect(
      component.canManageEntry({
        _id: 'entry-id',
        userId: 'another-user',
        title: 'Wpis',
        description: 'Opis',
        category: 'other',
        status: 'open',
        createdAt: '',
      }),
    ).toBe(true);
  });

  it('shows add-entry validation inside the modal without calling the service', () => {
    component.openAddEntryModal();
    fixture.detectChanges();
    component.addEntry({ title: '', description: '', category: '', status: 'open', imageFile: null, removeImage: false });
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
    component.addEntry({
      title: 'Problem',
      description: 'Opis problemu',
      category: '',
      status: 'open',
      imageFile: null,
      removeImage: false,
    });

    expect(entryServiceMock.addEntry).not.toHaveBeenCalled();
    expect(component.formErrors().category).toBe('Kategoria zgłoszenia jest wymagana.');
  });

  it('rejects invisible whitespace in entry fields', () => {
    component.addEntry({
      title: '\u200B\uFEFF',
      description: '\u200B',
      category: 'technical',
      status: 'open',
      imageFile: null,
      removeImage: false,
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
