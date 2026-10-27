import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Entry } from './entry';

describe('Entry', () => {
  let service: Entry;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Entry);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('adds an entry', () => {
    let message = '';

    service.addEntry('Pierwszy wpis', 'Opis wpisu', 'technical', (responseMessage) => {
      message = responseMessage;
    }, () => {});

    const request = httpTesting.expectOne('http://localhost:3000/api/entry');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      title: 'Pierwszy wpis',
      description: 'Opis wpisu',
      category: 'technical',
    });
    expect(request.request.withCredentials).toBe(true);

    request.flush({ message: 'Wpis dodano poprawnie' });

    expect(message).toBe('Wpis dodano poprawnie');
  });

  it('gets entries', () => {
    let entries: { _id: string; title: string }[] = [];

    service.getEntries((responseEntries) => {
      entries = responseEntries;
    }, () => {});

    const request = httpTesting.expectOne('http://localhost:3000/api/entries/');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({
      entries: [{
        _id: 'entry-id',
        userId: 'user-id',
        title: 'Pierwszy wpis',
        description: 'Opis wpisu',
        category: 'technical',
        status: 'new',
        createdAt: '2026-10-26T17:50:00.000Z',
      }],
    });

    expect(entries).toEqual([{
      _id: 'entry-id',
      userId: 'user-id',
      title: 'Pierwszy wpis',
      description: 'Opis wpisu',
      category: 'technical',
      status: 'new',
      createdAt: '2026-10-26T17:50:00.000Z',
    }]);
  });

  it('updates an entry', () => {
    let message = '';

    service.updateEntry(
      'entry-id',
      'Zmieniony tytuł',
      'Zmieniony opis',
      'account',
      (responseMessage) => {
        message = responseMessage;
      },
      () => {},
    );

    const request = httpTesting.expectOne('http://localhost:3000/api/entry/entry-id');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      title: 'Zmieniony tytuł',
      description: 'Zmieniony opis',
      category: 'account',
    });
    expect(request.request.withCredentials).toBe(true);

    request.flush({ message: 'Wpis zaktualizowano poprawnie' });

    expect(message).toBe('Wpis zaktualizowano poprawnie');
  });

  it('deletes an entry', () => {
    let message = '';

    service.deleteEntry(
      'entry-id',
      (responseMessage) => {
        message = responseMessage;
      },
      () => {},
    );

    const request = httpTesting.expectOne('http://localhost:3000/api/entry/entry-id');
    expect(request.request.method).toBe('DELETE');
    expect(request.request.withCredentials).toBe(true);

    request.flush({ message: 'Wpis usunięto poprawnie' });

    expect(message).toBe('Wpis usunięto poprawnie');
  });
});
