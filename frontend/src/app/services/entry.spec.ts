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

    service.addEntry(
      'Pierwszy wpis',
      'Opis wpisu',
      'technical',
      (responseMessage) => {
        message = responseMessage;
      },
      () => {},
    );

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

  it('uploads an entry image as raw file bytes', () => {
    let message = '';
    const file = new File(['png-bytes'], 'zrzut.png', { type: 'image/png' });

    service.uploadEntryImage(
      'entry-id',
      file,
      (responseMessage) => {
        message = responseMessage;
      },
      () => {},
    );

    const request = httpTesting.expectOne('http://localhost:3000/api/entry/entry-id/image');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toBe(file);
    expect(request.request.headers.get('Content-Type')).toBe('image/png');
    expect(request.request.withCredentials).toBe(true);

    request.flush({ message: 'Obraz zapisano poprawnie' });

    expect(message).toBe('Obraz zapisano poprawnie');
  });

  it('passes the rate limit message to the add entry error callback', () => {
    let errorMessage = '';

    service.addEntry(
      'Pierwszy wpis',
      'Opis wpisu',
      'technical',
      () => {},
      (message) => {
        errorMessage = message;
      },
    );

    const request = httpTesting.expectOne('http://localhost:3000/api/entry');
    request.flush(
      { message: 'Zbyt wiele zapytań. Spróbuj ponownie później.' },
      { status: 429, statusText: 'Too Many Requests' },
    );

    expect(errorMessage).toBe('Zbyt wiele zapytań. Spróbuj ponownie później.');
  });

  it('gets entries', () => {
    let entries: { _id: string; title: string }[] = [];

    service.getEntries({
      page: 2,
      limit: 2,
      sort: 'title',
      order: 'asc',
      category: 'technical',
      status: 'open',
      scope: 'mine',
    }, (response) => {
      entries = response.entries;
    }, () => {});

    const request = httpTesting.expectOne(
      'http://localhost:3000/api/entries/?page=2&limit=2&sort=title&order=asc&category=technical&status=open&scope=mine',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({
      entries: [{
        _id: 'entry-id',
        userId: 'user-id',
        title: 'Pierwszy wpis',
        description: 'Opis wpisu',
        category: 'technical',
        status: 'open',
        createdAt: '2026-10-26T17:50:00.000Z',
      }],
      pagination: {page: 2, limit: 2, total: 1, totalPages: 1},
    });

    expect(entries).toEqual([{
      _id: 'entry-id',
      userId: 'user-id',
      title: 'Pierwszy wpis',
      description: 'Opis wpisu',
      category: 'technical',
      status: 'open',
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
      'closed',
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
      status: 'closed',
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

  it('gets messages for an entry', () => {
    let messages: { content: string }[] = [];

    service.getMessages('entry-id', (responseMessages) => {
      messages = responseMessages;
    }, () => {});

    const request = httpTesting.expectOne(
      'http://localhost:3000/api/entry/entry-id/messages',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush({messages: [{content: 'Rozwiązanie'}]});

    expect(messages).toEqual([{content: 'Rozwiązanie'}]);
  });

  it('adds a message to an entry', () => {
    let message = '';

    service.addMessage(
      'entry-id',
      'Rozwiązanie',
      true,
      (responseMessage) => {
        message = responseMessage;
      },
      () => {},
    );

    const request = httpTesting.expectOne(
      'http://localhost:3000/api/entry/entry-id/messages',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      content: 'Rozwiązanie',
      closeEntry: true,
    });
    expect(request.request.withCredentials).toBe(true);

    request.flush({message: 'Wiadomość dodano poprawnie'});

    expect(message).toBe('Wiadomość dodano poprawnie');
  });

  it('updates a message', () => {
    let message = '';

    service.updateMessage(
      'entry-id',
      'message-id',
      'Zmieniona wiadomość',
      (responseMessage) => {
        message = responseMessage;
      },
      () => {},
    );

    const request = httpTesting.expectOne(
      'http://localhost:3000/api/entry/entry-id/messages/message-id',
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({content: 'Zmieniona wiadomość'});
    expect(request.request.withCredentials).toBe(true);

    request.flush({message: 'Wiadomość zaktualizowano poprawnie'});

    expect(message).toBe('Wiadomość zaktualizowano poprawnie');
  });

  it('deletes a message', () => {
    let message = '';

    service.deleteMessage(
      'entry-id',
      'message-id',
      (responseMessage) => {
        message = responseMessage;
      },
      () => {},
    );

    const request = httpTesting.expectOne(
      'http://localhost:3000/api/entry/entry-id/messages/message-id',
    );
    expect(request.request.method).toBe('DELETE');
    expect(request.request.withCredentials).toBe(true);

    request.flush({message: 'Wiadomość usunięto poprawnie'});

    expect(message).toBe('Wiadomość usunięto poprawnie');
  });
});
